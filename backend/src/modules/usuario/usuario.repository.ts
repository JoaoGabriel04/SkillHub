import prisma from "../../configs/prisma.js";
import { contaPlataforma } from "../../configs/creditos.js";

// Dados públicos de um usuário (Fase 17D). O módulo user (a conta do próprio usuário) não é tocado.
const usuarioRepository = {
  // Fase 19B: só Colaborador com perfil completo, mais recentes primeiro (sem ranking). Do usuário saem apenas
  // nome, foto, cidade e as qualidades; nunca bairro, endereço ou contato.
  colaboradores: (limit: number, cursor?: string) =>
    prisma.user.findMany({
      where: { perfil: "Colaborador", profileComplete: true, id: { not: contaPlataforma().id } },
      select: { id: true, fullName: true, urlPhoto: true, cidade: true, competencias: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    }),

  // Fase 20A: o que o resumo público precisa saber da pessoa
  buscar: (id: string) => prisma.user.findUnique({ where: { id }, select: { perfil: true, ramo: true, sobre: true } }),

  // pedidos concluídos em que a pessoa participou, como autor ou como colaborador
  colaboracoes: (id: string) =>
    prisma.servico.count({ where: { status: "CONCLUIDO", OR: [{ autorId: id }, { colaboradorId: id }] } }),
};

export default usuarioRepository;
