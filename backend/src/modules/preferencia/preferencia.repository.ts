import prisma from "../../configs/prisma.js";

type Dados = { pulado: boolean; areas: string[]; objetivos: string[]; especialidades: string[]; atendimento: string[] };

const campos = { pulado: true, areas: true, objetivos: true, especialidades: true, atendimento: true } as const;

const preferenciaRepository = {
  usuarioExiste: async (id: string) => !!(await prisma.user.findUnique({ where: { id }, select: { id: true } })),
  buscar: (userId: string) => prisma.preferenciaUsuario.findUnique({ where: { userId }, select: campos }),
  salvar: (userId: string, dados: Dados) =>
    prisma.preferenciaUsuario.upsert({ where: { userId }, create: { userId, ...dados }, update: dados, select: campos }),
};

export default preferenciaRepository;
