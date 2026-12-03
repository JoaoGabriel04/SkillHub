import type { EtapaTalento } from "@prisma/client";
import prisma from "../../configs/prisma.js";
import { contaPlataforma } from "../../configs/creditos.js";
import { AppError } from "../../utils/AppError.js";

export const LIMITE_DO_PIPELINE = 200;

// Do talento saem só nome, foto, cidade e qualidades: nunca bairro, endereço, documento ou contato
const TALENTO_SELECT = { id: true, fullName: true, urlPhoto: true, cidade: true, competencias: true } as const;

const talentoValido = () => ({ perfil: "Colaborador", profileComplete: true, id: { not: contaPlataforma().id } });

const empresaRepository = {
  buscarConta: (id: string) => prisma.user.findUnique({ where: { id }, select: { perfil: true, profileComplete: true } }),

  // os filtros por texto e por nota são aplicados no service: no volume do piloto, uma leitura só basta
  talentos: () => prisma.user.findMany({ where: talentoValido(), select: TALENTO_SELECT, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),

  ehTalento: async (id: string) => (await prisma.user.count({ where: { AND: [talentoValido(), { id }] } })) > 0,

  notas: (ids: string[]) =>
    prisma.avaliacao.groupBy({ by: ["avaliadoId"], where: { avaliadoId: { in: ids } }, _sum: { nota: true }, _count: { _all: true } }),

  concluidos: (ids: string[]) =>
    prisma.servico.groupBy({ by: ["colaboradorId"], where: { status: "CONCLUIDO", colaboradorId: { in: ids } }, _count: { _all: true } }),

  etapas: (empresaId: string) => prisma.talentoSalvo.findMany({ where: { empresaId }, select: { talentoId: true, etapa: true } }),

  // o limite é conferido com a linha da empresa travada: duas inclusões juntas não passam do máximo
  salvar: (empresaId: string, talentoId: string) =>
    prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${empresaId} FOR UPDATE`;
      if (await tx.talentoSalvo.findUnique({ where: { empresaId_talentoId: { empresaId, talentoId } } })) {
        throw new AppError("Esse talento já está no seu pipeline", 409);
      }
      if ((await tx.talentoSalvo.count({ where: { empresaId } })) >= LIMITE_DO_PIPELINE) {
        throw new AppError(`O pipeline vai até ${LIMITE_DO_PIPELINE} talentos`, 409);
      }
      return tx.talentoSalvo.create({ data: { empresaId, talentoId } });
    }),

  // updateMany e deleteMany com a empresa no filtro: uma empresa não alcança a linha da outra
  mudar: async (empresaId: string, talentoId: string, data: { etapa?: EtapaTalento; nota?: string | null }) =>
    (await prisma.talentoSalvo.updateMany({ where: { empresaId, talentoId }, data })).count,

  remover: async (empresaId: string, talentoId: string) => (await prisma.talentoSalvo.deleteMany({ where: { empresaId, talentoId } })).count,

  pipeline: (empresaId: string) =>
    prisma.talentoSalvo.findMany({
      where: { empresaId, talento: talentoValido() },
      include: { talento: { select: TALENTO_SELECT } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),

  pedidosComTalentos: (empresaId: string, ids: string[]) =>
    Promise.all([
      prisma.servico.groupBy({ by: ["colaboradorId"], where: { autorId: empresaId, colaboradorId: { in: ids } }, _count: { _all: true } }),
      prisma.pedidoProduto.groupBy({ by: ["vendedorId"], where: { compradorId: empresaId, vendedorId: { in: ids } }, _count: { _all: true } }),
    ]),

  avaliacoesTrocadas: (empresaId: string, ids: string[]) =>
    prisma.avaliacao.findMany({
      where: { OR: [{ avaliadorId: empresaId, avaliadoId: { in: ids } }, { avaliadorId: { in: ids }, avaliadoId: empresaId }] },
      select: { id: true, avaliadorId: true, avaliadoId: true, nota: true, comentario: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),

  // resumo: tudo derivado das tabelas, nada guardado
  resumo: async (empresaId: string, inicioDoMes: Date) => {
    const [porStatus, contratacoes, concluidosNoMes, produtos] = await Promise.all([
      prisma.servico.groupBy({ by: ["status"], where: { autorId: empresaId }, _count: { _all: true } }),
      prisma.servico.count({ where: { autorId: empresaId, aceitoEm: { not: null } } }),
      prisma.servico.findMany({ where: { autorId: empresaId, status: "CONCLUIDO", concluidoEm: { gte: inicioDoMes } }, select: { id: true } }),
      prisma.pedidoProduto.aggregate({ where: { compradorId: empresaId, status: "CONCLUIDO", concluidoEm: { gte: inicioDoMes } }, _sum: { total: true } }),
    ]);
    // o pago num serviço concluído é o que foi reservado menos o que voltou
    const servicos = await prisma.transacaoCredito.aggregate({
      where: { userId: empresaId, tipo: { in: ["RESERVA", "ESTORNO"] }, servicoId: { in: concluidosNoMes.map((s) => s.id) } },
      _sum: { valor: true },
    });
    return { porStatus, contratacoes, pagoEmServicos: -(servicos._sum.valor ?? 0), pagoEmProdutos: produtos._sum.total ?? 0 };
  },
};

export default empresaRepository;
