// ImpactScore: só leitura. Calculado na consulta a partir das avaliações e dos pedidos concluídos, sem tabela própria,
// o que também permite recalcular o índice "como era" numa data (a validade preditiva).
import prisma from "../../configs/prisma.js";
import { ehContaPlataforma } from "../../configs/creditos.js";
import { AppError } from "../../utils/AppError.js";
import { calcular, type Avaliacao, type ImpactScore, type MediasGerais } from "./formula.js";

export type Recebida = Avaliacao & { talentoId: string; createdAt: Date };

// Avaliações recebidas COMO talento: as da 18C têm nota técnica; as anteriores (uma nota só) valem para as duas
// dimensões quando o avaliado era quem executou o pedido.
export async function avaliacoesDeTalentos(talentoIds?: string[]): Promise<Recebida[]> {
  const linhas = await prisma.avaliacao.findMany({
    where: talentoIds ? { avaliadoId: { in: talentoIds } } : {},
    select: {
      avaliadoId: true,
      nota: true,
      notaTecnica: true,
      notaComportamental: true,
      createdAt: true,
      servico: { select: { colaboradorId: true } },
    },
  });
  return linhas
    .filter((a) => a.notaTecnica !== null || (a.notaComportamental === null && a.servico?.colaboradorId === a.avaliadoId))
    .map((a) => ({
      talentoId: a.avaliadoId,
      tecnica: a.notaTecnica ?? a.nota,
      comportamental: a.notaComportamental ?? a.nota,
      createdAt: a.createdAt,
    }));
}

// média de todos os talentos da plataforma; sem nenhuma avaliação, o meio da escala
export function mediasGerais(todas: Avaliacao[]): MediasGerais {
  const media = (f: (a: Avaliacao) => number) => (todas.length ? todas.reduce((s, a) => s + f(a), 0) / todas.length : 3);
  return { tecnica: media((a) => a.tecnica), comportamental: media((a) => a.comportamental) };
}

// interações concluídas como talento: pedidos de serviço executados e pedidos de produto vendidos
export async function interacoesConcluidas(talentoIds: string[]): Promise<{ talentoId: string; em: Date }[]> {
  const [servicos, vendas] = await Promise.all([
    prisma.servico.findMany({
      where: { status: "CONCLUIDO", colaboradorId: { in: talentoIds } },
      select: { colaboradorId: true, concluidoEm: true },
    }),
    prisma.pedidoProduto.findMany({
      where: { status: "CONCLUIDO", vendedorId: { in: talentoIds } },
      select: { vendedorId: true, concluidoEm: true },
    }),
  ]);
  return [
    ...servicos.map((s) => ({ talentoId: s.colaboradorId!, em: s.concluidoEm! })),
    ...vendas.map((v) => ({ talentoId: v.vendedorId!, em: v.concluidoEm! })),
  ];
}

export async function dosTalentos(talentoIds: string[]): Promise<Map<string, ImpactScore>> {
  const [todas, interacoes] = await Promise.all([avaliacoesDeTalentos(), interacoesConcluidas(talentoIds)]);
  const gerais = mediasGerais(todas);
  return new Map(
    talentoIds.map((id) => [
      id,
      calcular(todas.filter((a) => a.talentoId === id), interacoes.filter((i) => i.talentoId === id).length, gerais),
    ])
  );
}

const impactScoreService = {
  // D5: só talentos (Colaborador). D6: o dono vê o detalhamento; os outros, o resultado.
  async doUsuario(id: string, quemPergunta: string) {
    const usuario = ehContaPlataforma(id) ? null : await prisma.user.findUnique({ where: { id }, select: { perfil: true } });
    if (!usuario) throw new AppError("Usuário não encontrado", 404);
    if (usuario.perfil !== "Colaborador") throw new AppError("O ImpactScore é só de colaboradores", 404);
    const { detalhe, ...resultado } = (await dosTalentos([id])).get(id)!;
    return id === quemPergunta ? { ...resultado, detalhe } : resultado;
  },
};

export default impactScoreService;
