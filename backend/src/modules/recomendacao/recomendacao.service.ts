import { z } from "zod";
import { AppError } from "../../utils/AppError.js";
import { toServicoResposta } from "../servico/servico.service.js";
import type { ServicoComAutor } from "../servico/servico.repository.js";
import { historicoDosTalentos, MAXIMO_DE_CANDIDATOS, paraPedido, paraPedidoSelect, paraTalento, paraTalentoSelect } from "../skillmatch/dados.repository.js";
import { grupoDe } from "../skillmatch/grupo.js";
import { VERSAO_V1 } from "../skillmatch/pontuacao.js";
import { pedidosParaTalento } from "../skillmatch/ranking.js";
import prisma from "../../configs/prisma.js";
import { filtroDoBaseline, MAXIMO, VERSAO } from "./baseline.js";
import recomendacaoRepository, { type Passo } from "./recomendacao.repository.js";

const naoEncontrada = () => new AppError("Recomendação não encontrada", 404);

type Escolhido = { servico: ServicoComAutor; motivos: string[]; pontuacao?: number; componentes?: object };

async function pelaBaseline(userId: string, areas: string[]): Promise<Escolhido[]> {
  const { categorias, motivo } = filtroDoBaseline(areas);
  return (await recomendacaoRepository.candidatos(userId, categorias, MAXIMO)).map((servico) => ({ servico, motivos: [motivo] }));
}

async function pelaV1(userId: string): Promise<Escolhido[]> {
  const [usuario, servicos, historico] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: paraTalentoSelect }),
    recomendacaoRepository.disponiveisParaPontuar(userId, paraPedidoSelect, MAXIMO_DE_CANDIDATOS),
    historicoDosTalentos(),
  ]);
  const itens = pedidosParaTalento(paraTalento(usuario), servicos.map(paraPedido), historico, new Date(), MAXIMO);
  const porId = new Map((await recomendacaoRepository.porIds(itens.map((i) => i.id))).map((s) => [s.id, s]));
  return itens.map((i) => ({ servico: porId.get(i.id)!, motivos: i.motivos, pontuacao: i.pontuacao, componentes: i.componentes }));
}

const recomendacaoService = {
  // Só Colaborador (D2). Entregar já é registrar: o que sai daqui fica como "mostrada".
  // Os convites aparecem para os dois grupos: são uma ação do cliente, não do algoritmo.
  async listar(userId: string) {
    const usuario = await recomendacaoRepository.usuario(userId);
    if (!usuario) throw new AppError("Usuário não encontrado", 401);
    if (usuario.perfil !== "Colaborador" || !usuario.profileComplete) throw new AppError("As recomendações são para colaboradores", 403);

    const grupo = await grupoDe(userId);
    const versao = grupo === "V1" ? VERSAO_V1 : VERSAO;
    const escolhidos = grupo === "V1" ? await pelaV1(userId) : await pelaBaseline(userId, usuario.preferencia?.areas ?? []);

    const convites = (await recomendacaoRepository.convites(userId)).map((c) => ({ sugestaoId: c.id, servico: toServicoResposta(c.servico!) }));
    if (!escolhidos.length) return { recomendacoes: [], convites };

    await recomendacaoRepository.registrar(
      escolhidos.map((e, i) => ({
        userId,
        servicoId: e.servico.id,
        versao,
        grupo,
        posicao: i + 1,
        motivo: e.motivos[0] ?? "GERAL",
        motivos: e.motivos,
        pontuacao: e.pontuacao,
        componentes: e.componentes,
      }))
    );
    const registros = new Map(
      (await recomendacaoRepository.doUsuario(userId, versao, escolhidos.map((e) => e.servico.id))).map((r) => [r.servicoId, r])
    );
    const recomendacoes = escolhidos.map((e) => {
      const r = registros.get(e.servico.id)!;
      return {
        recomendacaoId: r.id,
        motivo: r.motivo,
        motivos: e.motivos, // os de agora; o registro guarda os da primeira entrega
        util: !!r.utilEm,
        servico: toServicoResposta(e.servico),
      };
    });
    return { recomendacoes, convites };
  },

  // clique, "Foi útil" e "Não é para mim": só o dono
  async marcar(userId: string, id: string, passo: Extract<Passo, "clicadaEm" | "descartadaEm" | "utilEm">) {
    if (!z.uuid().safeParse(id).success) throw naoEncontrada();
    const { count } = await recomendacaoRepository.marcar(id, userId, passo);
    if (count) return;
    const registro = await recomendacaoRepository.dono(id);
    if (!registro) throw naoEncontrada();
    if (registro.userId !== userId) throw new AppError("Esta recomendação é de outra pessoa", 403);
    // já estava marcada: a primeira data fica
  },

  // Chamado DEPOIS de candidatar ou aceitar darem certo (D4). Nunca lança: uma falha no registro da pesquisa não pode
  // impedir uma contratação nem tocar no fluxo de créditos.
  async registrarPasso(userId: string, servicoId: string, passo: Extract<Passo, "candidatouEm" | "aceitaEm">) {
    try {
      await recomendacaoRepository.marcarPorServico(userId, servicoId, passo);
    } catch (err) {
      console.error("[recomendacao] falha ao registrar", passo, err);
    }
  },
};

export default recomendacaoService;
