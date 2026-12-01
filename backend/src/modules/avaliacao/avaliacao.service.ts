import { Prisma } from "@prisma/client";
import { ehContaPlataforma } from "../../configs/creditos.js";
import { AppError } from "../../utils/AppError.js";
import { toAutorResumo } from "../../utils/autorResumo.js";
import avaliacaoRepository, { type AvaliacaoCompleta } from "./avaliacao.repository.js";
import type { AvaliarInput, ListarAvaliacoesInput } from "./avaliacao.schema.js";

const pedidoNaoEncontrado = () => new AppError("Pedido não encontrado", 404);

// "Pedido: nome do primeiro item (+N)", o mesmo rótulo do extrato de créditos
const rotuloDoPedido = (itens: { nome: string }[]) => `Pedido: ${itens[0]?.nome ?? "sem itens"}${itens.length > 1 ? ` (+${itens.length - 1})` : ""}`;

// Resposta da API: pessoas só com id, nome e foto; a origem (serviço ou pedido de produto) só com id e título ou rótulo.
// Conta de quem avaliou excluída ou origem apagada: null, sem nenhum dado de quem saiu ("Usuário removido" na tela)
const toAvaliacaoResposta = (a: AvaliacaoCompleta) => ({
  id: a.id,
  nota: a.nota, // o resumo geral (1 a 5)
  notaTecnica: a.notaTecnica, // null: avaliação de cliente ou comprador, ou anterior à 18C
  notaComportamental: a.notaComportamental, // null: avaliação anterior à 18C
  comentario: a.comentario,
  createdAt: a.createdAt.toISOString(),
  avaliador: a.avaliador ? toAutorResumo(a.avaliador) : null,
  avaliado: toAutorResumo(a.avaliado),
  servico: a.servico,
  pedido: a.pedido ? { id: a.pedido.id, rotulo: rotuloDoPedido(a.pedido.itens) } : null,
});

// A origem de uma avaliação: um pedido de serviço ou um pedido de produto. Nos dois há um contratante (autor do pedido ou
// comprador) e um talento (colaborador ou vendedor); o talento é quem recebe a nota técnica.
type Origem = {
  concluido: boolean;
  contratanteId: string | null;
  talentoId: string | null;
  chave: { servicoId: string } | { pedidoId: string };
  semTalento: string; // 409 quando o contratante avalia e o talento já saiu
};

// cancelado só existe para o autor, como em GET /servicos/:id
async function origemDoServico(servicoId: string, usuarioId: string): Promise<Origem> {
  const servico = await avaliacaoRepository.buscarServico(servicoId);
  if (!servico || (servico.status === "CANCELADO" && servico.autorId !== usuarioId)) throw pedidoNaoEncontrado();
  return {
    concluido: servico.status === "CONCLUIDO",
    contratanteId: servico.autorId,
    talentoId: servico.colaboradorId,
    chave: { servicoId },
    semTalento: "O colaborador não está mais no SkillHub",
  };
}

async function origemDoPedido(pedidoId: string): Promise<Origem> {
  const pedido = await avaliacaoRepository.buscarPedido(pedidoId);
  if (!pedido) throw pedidoNaoEncontrado();
  return {
    concluido: pedido.status === "CONCLUIDO",
    contratanteId: pedido.compradorId,
    talentoId: pedido.vendedorId,
    chave: { pedidoId },
    semTalento: "A outra parte não está mais no SkillHub",
  };
}

const ehParte = (o: Origem, usuarioId: string) => o.contratanteId === usuarioId || o.talentoId === usuarioId;

// média (uma casa, de soma e contagem: sem arredondar um float já inexato) e total das avaliações recebidas, das duas origens
async function mediaETotal(usuarioId: string) {
  const { _sum, _count } = await avaliacaoRepository.agregado(usuarioId);
  return { media: _count ? Math.round(((_sum.nota ?? 0) * 10) / _count) / 10 : null, total: _count };
}

// Só as partes de uma origem concluída, uma vez cada. Quem é avaliado sai da origem, nunca do corpo.
// A nota técnica só vale para quem avalia o talento; a geral é a média arredondada das notas dadas.
async function avaliar(origem: Origem, usuarioId: string, dados: AvaliarInput) {
  if (!ehParte(origem, usuarioId)) throw new AppError("Só quem participou do pedido pode avaliá-lo", 403);
  if (!origem.concluido) throw new AppError("Só dá para avaliar um pedido concluído", 409);
  const avaliaOTalento = origem.contratanteId === usuarioId;
  const avaliadoId = avaliaOTalento ? origem.talentoId : origem.contratanteId;
  if (!avaliadoId) throw new AppError(avaliaOTalento ? origem.semTalento : "A outra parte não está mais no SkillHub", 409);

  const tecnica = dados.notaTecnica ?? null;
  if (avaliaOTalento && tecnica === null) throw new AppError("Informe a nota técnica", 400);
  if (!avaliaOTalento && tecnica !== null) throw new AppError("A nota técnica só vale para quem prestou o serviço ou vendeu o produto", 400);
  const nota = tecnica === null ? dados.notaComportamental : Math.round((tecnica + dados.notaComportamental) / 2);

  try {
    return toAvaliacaoResposta(
      await avaliacaoRepository.criar({
        ...origem.chave,
        avaliadorId: usuarioId,
        avaliadoId,
        nota,
        notaTecnica: tecnica,
        notaComportamental: dados.notaComportamental,
        comentario: dados.comentario,
      })
    );
  } catch (err) {
    // @@unique([servicoId, avaliadorId]) e @@unique([pedidoId, avaliadorId]): também resolvem duas avaliações ao mesmo tempo
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") throw new AppError("Você já avaliou este pedido", 409);
    throw err;
  }
}

const avaliacaoService = {
  mediaETotal,

  avaliar: async (servicoId: string, usuarioId: string, dados: AvaliarInput) =>
    avaliar(await origemDoServico(servicoId, usuarioId), usuarioId, dados),

  // Fase 18C: o mesmo, para um pedido de produto
  avaliarPedido: async (pedidoId: string, usuarioId: string, dados: AvaliarInput) =>
    avaliar(await origemDoPedido(pedidoId), usuarioId, dados),

  // as até duas avaliações do pedido, para o detalhe (só as partes)
  doServico: async (servicoId: string, usuarioId: string) => {
    const origem = await origemDoServico(servicoId, usuarioId);
    if (!ehParte(origem, usuarioId)) throw new AppError("Só quem participou do pedido vê as avaliações", 403);
    return (await avaliacaoRepository.listarDoServico(servicoId)).map(toAvaliacaoResposta);
  },

  doPedido: async (pedidoId: string, usuarioId: string) => {
    const origem = await origemDoPedido(pedidoId);
    if (!ehParte(origem, usuarioId)) throw new AppError("Só quem participou do pedido vê as avaliações", 403);
    return (await avaliacaoRepository.listarDoPedido(pedidoId)).map(toAvaliacaoResposta);
  },

  // o resumo público das avaliações recebidas: média (uma casa), total e a lista paginada
  doUsuario: async (usuarioId: string, { limit, cursor }: ListarAvaliacoesInput) => {
    // a conta da plataforma não tem perfil público
    if (ehContaPlataforma(usuarioId) || !(await avaliacaoRepository.usuarioExiste(usuarioId))) throw new AppError("Usuário não encontrado", 404);
    const [linhas, agregado] = await Promise.all([avaliacaoRepository.listarRecebidas(usuarioId, limit, cursor), mediaETotal(usuarioId)]);
    const temMais = linhas.length > limit;
    const pagina = temMais ? linhas.slice(0, limit) : linhas;
    return {
      ...agregado,
      avaliacoes: pagina.map(toAvaliacaoResposta),
      nextCursor: temMais ? pagina[pagina.length - 1].id : null,
    };
  },
};

export default avaliacaoService;
