import type { Prisma } from "@prisma/client";
import prisma from "../../configs/prisma.js";
import { AUTOR_RESUMO_SELECT } from "../../utils/autorResumo.js";

// Pessoas saem do banco só com id, nome e foto (toAutorResumo no service); o serviço, só com id e título;
// o pedido de produto, só com id e os nomes dos itens (o rótulo "Pedido: nome (+N)" é montado no service)
const comPessoas = {
  avaliador: { select: AUTOR_RESUMO_SELECT },
  avaliado: { select: AUTOR_RESUMO_SELECT },
  servico: { select: { id: true, titulo: true } },
  pedido: { select: { id: true, itens: { select: { nome: true }, orderBy: [{ nome: "asc" }, { id: "asc" }] } } },
} satisfies Prisma.AvaliacaoInclude;

export type AvaliacaoCompleta = Prisma.AvaliacaoGetPayload<{ include: typeof comPessoas }>;

const avaliacaoRepository = {
  // as partes do pedido e o status, para as regras de quem pode avaliar e ver
  buscarServico: (id: string) =>
    prisma.servico.findUnique({ where: { id }, select: { id: true, status: true, autorId: true, colaboradorId: true } }),

  // Fase 18C: o mesmo para o pedido de produto (só leitura; o pedido.repository continua sendo quem escreve nele)
  buscarPedido: (id: string) =>
    prisma.pedidoProduto.findUnique({ where: { id }, select: { id: true, status: true, compradorId: true, vendedorId: true } }),

  criar: (data: Prisma.AvaliacaoUncheckedCreateInput) => prisma.avaliacao.create({ data, include: comPessoas }),

  listarDoServico: (servicoId: string) =>
    prisma.avaliacao.findMany({ where: { servicoId }, include: comPessoas, orderBy: { createdAt: "asc" } }),

  listarDoPedido: (pedidoId: string) =>
    prisma.avaliacao.findMany({ where: { pedidoId }, include: comPessoas, orderBy: { createdAt: "asc" } }),

  listarRecebidas: (avaliadoId: string, limit: number, cursor?: string) =>
    prisma.avaliacao.findMany({
      where: { avaliadoId },
      include: comPessoas,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1, // um a mais para saber se há próxima página
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    }),

  // soma e contagem (a média sai delas no service, sem arredondar um float já arredondado); vale para as duas origens
  agregado: (avaliadoId: string) => prisma.avaliacao.aggregate({ where: { avaliadoId }, _sum: { nota: true }, _count: true }),

  usuarioExiste: async (id: string) => !!(await prisma.user.findUnique({ where: { id }, select: { id: true } })),
};

export default avaliacaoRepository;
