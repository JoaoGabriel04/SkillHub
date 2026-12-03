import prisma from "../../configs/prisma.js";
import type { HabilidadesDoPerfilInput } from "./habilidade.schema.js";

const campos = { id: true, nome: true, tipo: true, categoria: true, area: true } as const;

const habilidadeRepository = {
  // busca por nome ou sinônimo
  listar: (q?: string) =>
    prisma.habilidade.findMany({
      where: {
        ativa: true,
        ...(q && {
          OR: [{ nome: { contains: q, mode: "insensitive" } }, { sinonimos: { some: { termo: { equals: q, mode: "insensitive" } } } }],
        }),
      },
      select: campos,
      orderBy: [{ tipo: "asc" }, { categoria: "asc" }, { area: "asc" }, { nome: "asc" }],
    }),

  ativas: (ids: string[]) => prisma.habilidade.findMany({ where: { id: { in: ids }, ativa: true }, select: { id: true, tipo: true } }),

  perfil: (userId: string) => prisma.user.findUnique({ where: { id: userId }, select: { perfil: true } }),

  doUsuario: (userId: string) =>
    prisma.perfilHabilidade.findMany({
      where: { userId },
      select: { nivel: true, anos: true, verificacao: true, habilidade: { select: campos } },
      orderBy: { habilidade: { nome: "asc" } },
    }),

  trocarDoUsuario: (userId: string, linhas: HabilidadesDoPerfilInput["habilidades"]) =>
    prisma.$transaction([
      prisma.perfilHabilidade.deleteMany({ where: { userId } }),
      prisma.perfilHabilidade.createMany({ data: linhas.map((l) => ({ userId, ...l })) }),
    ]),
};

export default habilidadeRepository;
