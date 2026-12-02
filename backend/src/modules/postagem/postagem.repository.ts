import type { Prisma } from "@prisma/client";
import prisma from "../../configs/prisma.js";
import { AUTOR_RESUMO_SELECT } from "../../utils/autorResumo.js";

const comAutor = { autor: { select: AUTOR_RESUMO_SELECT } } satisfies Prisma.PostagemInclude;
export type PostagemComAutor = Prisma.PostagemGetPayload<{ include: typeof comAutor }>;

const postagemRepository = {
  perfil: (userId: string) => prisma.user.findUnique({ where: { id: userId }, select: { perfil: true, profileComplete: true } }),

  // Limite diário conferido na mesma transação da criação. A linha do usuário fica travada até o fim, então duas
  // criações simultâneas da mesma pessoa entram em fila e a contagem da segunda já vê a primeira.
  criarComLimite: (autorId: string, limite: number, desde: Date, data: Prisma.PostagemUncheckedCreateInput) =>
    prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${autorId} FOR UPDATE`;
      if ((await tx.postagem.count({ where: { autorId, createdAt: { gte: desde } } })) >= limite) return null;
      return tx.postagem.create({ data, include: comAutor });
    }),

  listar: (where: Prisma.PostagemWhereInput, orderBy: Prisma.PostagemOrderByWithRelationInput[], limit: number, cursor?: string) =>
    prisma.postagem.findMany({
      where,
      orderBy,
      include: comAutor,
      take: limit + 1, // um a mais para saber se há próxima página
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    }),

  buscar: (id: string) => prisma.postagem.findUnique({ where: { id }, include: comAutor }),

  excluirDoAutor: (id: string, autorId: string) => prisma.postagem.deleteMany({ where: { id, autorId } }),
};

export default postagemRepository;
