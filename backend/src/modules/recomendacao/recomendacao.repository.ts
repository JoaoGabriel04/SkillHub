import type { CategoriaServico, Prisma } from "@prisma/client";
import prisma from "../../configs/prisma.js";
import { comAutor } from "../servico/servico.repository.js";

export type Passo = "clicadaEm" | "descartadaEm" | "utilEm" | "candidatouEm" | "aceitaEm";

// pedidos abertos, de outra pessoa, sem candidatura dela, sem prazo vencido e que ela não descartou
const disponiveis = (userId: string): Prisma.ServicoWhereInput => ({
  status: "ABERTO",
  autorId: { not: userId },
  candidaturas: { none: { colaboradorId: userId } },
  OR: [{ prazo: null }, { prazo: { gte: new Date(new Date().toISOString().slice(0, 10)) } }],
  recomendacoes: { none: { userId, descartadaEm: { not: null } } },
});
const maisNovos = [{ createdAt: "desc" }, { id: "desc" }] as const satisfies Prisma.ServicoOrderByWithRelationInput[];

const recomendacaoRepository = {
  usuario: (id: string) =>
    prisma.user.findUnique({ where: { id }, select: { perfil: true, profileComplete: true, preferencia: { select: { areas: true } } } }),

  // baseline v0: mais novos primeiro
  candidatos: (userId: string, categorias: CategoriaServico[] | null, limite: number) =>
    prisma.servico.findMany({
      where: { ...disponiveis(userId), ...(categorias && { categoria: { in: categorias } }) },
      include: comAutor,
      orderBy: [...maisNovos],
      take: limite,
    }),

  disponiveisParaPontuar: <S extends Prisma.ServicoSelect>(userId: string, select: S, limite: number) =>
    prisma.servico.findMany({ where: disponiveis(userId), select, orderBy: [...maisNovos], take: limite }),

  porIds: (ids: string[]) => prisma.servico.findMany({ where: { id: { in: ids } }, include: comAutor }),

  // as já registradas continuam como estão (posição e data da primeira entrega)
  registrar: (linhas: Prisma.RecomendacaoCreateManyInput[]) => prisma.recomendacao.createMany({ data: linhas, skipDuplicates: true }),

  doUsuario: (userId: string, versao: string, servicoIds: string[]) =>
    prisma.recomendacao.findMany({
      where: { userId, versao, servicoId: { in: servicoIds } },
      select: { id: true, servicoId: true, motivo: true, motivos: true, utilEm: true },
    }),

  // convites que o talento recebeu em pedidos ainda disponíveis para ele
  convites: (talentoId: string) =>
    prisma.sugestaoTalento.findMany({
      where: { talentoId, convidadaEm: { not: null }, servico: disponiveis(talentoId) },
      select: { id: true, servico: { include: comAutor } },
      orderBy: { convidadaEm: "desc" },
    }),

  dono: (id: string) => prisma.recomendacao.findUnique({ where: { id }, select: { userId: true } }),

  // só a primeira vez de cada passo é gravada
  marcar: (id: string, userId: string, passo: Passo) =>
    prisma.recomendacao.updateMany({ where: { id, userId, [passo]: null }, data: { [passo]: new Date() } }),

  // candidatar e aceitar valem para os dois registros: o que o talento viu e o que o cliente viu
  marcarPorServico: (userId: string, servicoId: string, passo: Extract<Passo, "candidatouEm" | "aceitaEm">) =>
    prisma.$transaction([
      prisma.recomendacao.updateMany({ where: { userId, servicoId, [passo]: null }, data: { [passo]: new Date() } }),
      prisma.sugestaoTalento.updateMany({ where: { talentoId: userId, servicoId, [passo]: null }, data: { [passo]: new Date() } }),
    ]),
};

export default recomendacaoRepository;
