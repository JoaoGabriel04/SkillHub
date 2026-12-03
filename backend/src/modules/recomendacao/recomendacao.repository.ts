import type { CategoriaServico, Prisma } from "@prisma/client";
import prisma from "../../configs/prisma.js";
import { comAutor } from "../servico/servico.repository.js";
import { VERSAO } from "./baseline.js";

export type Passo = "clicadaEm" | "descartadaEm" | "candidatouEm" | "aceitaEm";

const recomendacaoRepository = {
  usuario: (id: string) =>
    prisma.user.findUnique({ where: { id }, select: { perfil: true, profileComplete: true, preferencia: { select: { areas: true } } } }),

  // pedidos abertos, de outra pessoa, sem candidatura dela, sem prazo vencido e que ela não descartou; mais novos primeiro
  candidatos: (userId: string, categorias: CategoriaServico[] | null, limite: number) =>
    prisma.servico.findMany({
      where: {
        status: "ABERTO",
        autorId: { not: userId },
        candidaturas: { none: { colaboradorId: userId } },
        OR: [{ prazo: null }, { prazo: { gte: new Date(new Date().toISOString().slice(0, 10)) } }],
        recomendacoes: { none: { userId, descartadaEm: { not: null } } },
        ...(categorias && { categoria: { in: categorias } }),
      },
      include: comAutor,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limite,
    }),

  // as já registradas continuam como estão (posição e data da primeira entrega)
  registrar: (linhas: Prisma.RecomendacaoCreateManyInput[]) => prisma.recomendacao.createMany({ data: linhas, skipDuplicates: true }),

  doUsuario: (userId: string, servicoIds: string[]) =>
    prisma.recomendacao.findMany({ where: { userId, versao: VERSAO, servicoId: { in: servicoIds } }, select: { id: true, servicoId: true, motivo: true } }),

  dono: (id: string) => prisma.recomendacao.findUnique({ where: { id }, select: { userId: true } }),

  // só a primeira vez de cada passo é gravada
  marcar: (id: string, userId: string, passo: Passo) =>
    prisma.recomendacao.updateMany({ where: { id, userId, [passo]: null }, data: { [passo]: new Date() } }),

  marcarPorServico: (userId: string, servicoId: string, passo: Passo) =>
    prisma.recomendacao.updateMany({ where: { userId, servicoId, [passo]: null }, data: { [passo]: new Date() } }),
};

export default recomendacaoRepository;
