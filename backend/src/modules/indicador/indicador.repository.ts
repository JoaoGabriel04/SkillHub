import prisma from "../../configs/prisma.js";
import { contaPlataforma } from "../../configs/creditos.js";

// Só leitura (Fase 22A): nada aqui escreve no banco. Cada função recebe o período [inicio, fim) em UTC.
export type Periodo = { inicio: Date; fim: Date };

const noPeriodo = ({ inicio, fim }: Periodo) => ({ gte: inicio, lt: fim });

const indicadorRepository = {
  emailDoUsuario: async (id: string) => (await prisma.user.findUnique({ where: { id }, select: { email: true } }))?.email ?? null,

  // cadastros do mês por perfil (a conta da plataforma não tem perfil e fica de fora)
  contarCadastros: (perfis: string[], periodo: Periodo) =>
    prisma.user.count({ where: { perfil: { in: perfis }, createdAt: noPeriodo(periodo), id: { not: contaPlataforma().id } } }),

  contarServicosConcluidos: (periodo: Periodo) =>
    prisma.servico.count({ where: { status: "CONCLUIDO", concluidoEm: noPeriodo(periodo) } }),

  contarPedidosConcluidos: (periodo: Periodo) =>
    prisma.pedidoProduto.count({ where: { status: "CONCLUIDO", concluidoEm: noPeriodo(periodo) } }),

  // contratações do mês: o prazo entre postar e aceitar a candidatura
  contratacoesDoMes: (periodo: Periodo) =>
    prisma.servico.findMany({ where: { aceitoEm: noPeriodo(periodo) }, select: { createdAt: true, aceitoEm: true } }),

  // o que os talentos receberam no mês (já descontada a taxa, quando houver)
  rendaDoMes: (periodo: Periodo) =>
    prisma.transacaoCredito.aggregate({ where: { tipo: "RECEBIMENTO", createdAt: noPeriodo(periodo) }, _sum: { valor: true } }),

  notasDoMes: (periodo: Periodo) =>
    prisma.avaliacao.aggregate({ where: { createdAt: noPeriodo(periodo) }, _sum: { nota: true }, _count: true }),

  // Retenção: transações concluídas por talento até o fim do mês (acumulado), como colaborador de serviço ou vendedor de pedido
  servicosConcluidosPorColaborador: (fim: Date) =>
    prisma.servico.groupBy({ by: ["colaboradorId"], where: { status: "CONCLUIDO", concluidoEm: { lt: fim }, colaboradorId: { not: null } }, _count: { _all: true } }),

  pedidosConcluidosPorVendedor: (fim: Date) =>
    prisma.pedidoProduto.groupBy({ by: ["vendedorId"], where: { status: "CONCLUIDO", concluidoEm: { lt: fim }, vendedorId: { not: null } }, _count: { _all: true } }),

  // dos ids dados, quais são talentos (perfil Colaborador)
  idsDeTalentos: async (ids: string[]) =>
    (await prisma.user.findMany({ where: { id: { in: ids }, perfil: "Colaborador" }, select: { id: true } })).map((u) => u.id),
};

export default indicadorRepository;
