import { AppError } from "../../utils/AppError.js";
import empresaRepository, { LIMITE_DO_PIPELINE } from "./empresa.repository.js";
import type { ListarTalentosInput, MudarInput } from "./empresa.schema.js";

// abaixo disto a média não diz muito: "novo talento"
const MINIMO_DE_AVALIACOES = 3;

type Linha = Awaited<ReturnType<typeof empresaRepository.talentos>>[number];

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

async function exigirEmpresa(userId: string) {
  const conta = await empresaRepository.buscarConta(userId);
  if (conta?.perfil !== "Empresa" || !conta.profileComplete) throw new AppError("Disponível só para empresas com o cadastro completo", 403);
}

// cartão público do talento: média (uma casa), total, concluídos e o rótulo de novo
async function cartoes(linhas: Linha[]) {
  const ids = linhas.map((l) => l.id);
  const [notas, concluidos] = await Promise.all([empresaRepository.notas(ids), empresaRepository.concluidos(ids)]);
  const nota = new Map(notas.map((n) => [n.avaliadoId, n]));
  const feitos = new Map(concluidos.map((c) => [c.colaboradorId, c._count._all]));
  return linhas.map(({ id, fullName, urlPhoto, cidade, competencias }) => {
    const n = nota.get(id);
    const total = n?._count._all ?? 0;
    return {
      id,
      fullName,
      urlPhoto,
      cidade,
      qualidades: competencias.slice(0, 3),
      media: n ? Math.round(((n._sum.nota ?? 0) * 10) / total) / 10 : null,
      avaliacoes: total,
      concluidos: feitos.get(id) ?? 0,
      novo: total < MINIMO_DE_AVALIACOES,
    };
  });
}

// o mês corrente no horário de Brasília (UTC-3, sem horário de verão)
function inicioDoMes() {
  const local = new Date(Date.now() - 3 * 3600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1, 3));
}

const empresaService = {
  async resumo(empresaId: string) {
    await exigirEmpresa(empresaId);
    const r = await empresaRepository.resumo(empresaId, inicioDoMes());
    const status = Object.fromEntries(r.porStatus.map((s) => [s.status, s._count._all]));
    return {
      pedidos: { abertos: status.ABERTO ?? 0, emAndamento: status.EM_ANDAMENTO ?? 0, concluidos: status.CONCLUIDO ?? 0, cancelados: status.CANCELADO ?? 0 },
      contratacoes: r.contratacoes,
      mes: { pagoEmServicos: r.pagoEmServicos, pagoEmProdutos: r.pagoEmProdutos },
    };
  },

  async talentos(empresaId: string, f: ListarTalentosInput) {
    await exigirEmpresa(empresaId);
    const qualidade = f.qualidade && semAcento(f.qualidade);
    const cidade = f.cidade && semAcento(f.cidade);
    const linhas = (await empresaRepository.talentos()).filter(
      (l) => (!qualidade || l.competencias.some((c) => semAcento(c).includes(qualidade))) && (!cidade || semAcento(l.cidade ?? "").includes(cidade))
    );
    let lista = (await cartoes(linhas)).filter(
      (t) => (f.notaMinima === undefined || (t.media !== null && t.media >= f.notaMinima)) && (f.somenteNovos !== "true" || t.novo)
    );
    // ordem por média: só quem já tem avaliações suficientes (sem ranking sugerido)
    if (f.ordem === "media") lista = lista.filter((t) => !t.novo).sort((a, b) => b.media! - a.media! || b.avaliacoes - a.avaliacoes);

    const inicio = f.cursor ? lista.findIndex((t) => t.id === f.cursor) + 1 : 0;
    const pagina = f.cursor && inicio === 0 ? [] : lista.slice(inicio, inicio + f.limit);
    const etapas = new Map((await empresaRepository.etapas(empresaId)).map((e) => [e.talentoId, e.etapa]));
    return {
      talentos: pagina.map((t) => ({ ...t, etapa: etapas.get(t.id) ?? null })),
      nextCursor: pagina.length && inicio + pagina.length < lista.length ? pagina[pagina.length - 1].id : null,
    };
  },

  async salvar(empresaId: string, talentoId: string) {
    await exigirEmpresa(empresaId);
    if (!(await empresaRepository.ehTalento(talentoId))) throw new AppError("Talento não encontrado", 404);
    const salvo = await empresaRepository.salvar(empresaId, talentoId);
    return { talentoId, etapa: salvo.etapa };
  },

  async mudar(empresaId: string, talentoId: string, dados: MudarInput) {
    await exigirEmpresa(empresaId);
    const nota = dados.nota === undefined ? undefined : dados.nota || null;
    if (!(await empresaRepository.mudar(empresaId, talentoId, { etapa: dados.etapa, nota }))) {
      throw new AppError("Esse talento não está no seu pipeline", 404);
    }
  },

  async remover(empresaId: string, talentoId: string) {
    await exigirEmpresa(empresaId);
    if (!(await empresaRepository.remover(empresaId, talentoId))) throw new AppError("Esse talento não está no seu pipeline", 404);
  },

  async pipeline(empresaId: string) {
    await exigirEmpresa(empresaId);
    const linhas = await empresaRepository.pipeline(empresaId);
    const ids = linhas.map((l) => l.talentoId);
    const [lista, [servicos, produtos], avaliacoes] = await Promise.all([
      cartoes(linhas.map((l) => l.talento)),
      empresaRepository.pedidosComTalentos(empresaId, ids),
      empresaRepository.avaliacoesTrocadas(empresaId, ids),
    ]);
    return {
      limite: LIMITE_DO_PIPELINE,
      itens: linhas.map((l, i) => ({
        talento: lista[i],
        etapa: l.etapa,
        nota: l.nota,
        historico: {
          pedidos:
            (servicos.find((s) => s.colaboradorId === l.talentoId)?._count._all ?? 0) +
            (produtos.find((p) => p.vendedorId === l.talentoId)?._count._all ?? 0),
          avaliacoes: avaliacoes
            .filter((a) => a.avaliadorId === l.talentoId || a.avaliadoId === l.talentoId)
            .map((a) => ({
              id: a.id,
              de: a.avaliadorId === empresaId ? "EMPRESA" : "TALENTO",
              nota: a.nota,
              comentario: a.comentario,
              createdAt: a.createdAt.toISOString(),
            })),
        },
      })),
    };
  },
};

export default empresaService;
