import { Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";

export async function criarPostagem(autorId: string, dados: {
  tipo: string;
  titulo?: string;
  conteudo: string;
  tags?: string[];
  dataEvento?: Date;
}) {
  const usuario = await prisma.user.findUnique({
    where: { id: autorId },
  });

  if (!usuario) {
    throw new AppError(404, "Usuário não encontrado");
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const amanha = new Date(hoje);
  amanha.setDate(amanha.getDate() + 1);

  const countHoje = await prisma.postagem.count({
    where: {
      autorId,
      createdAt: {
        gte: hoje,
        lt: amanha,
      },
    },
  });

  if (countHoje >= 10) {
    throw new AppError(409, "Limite diário de 10 postagens excedido. Tente amanhã.");
  }

  const tipo = dados.tipo as "FEED" | "DUVIDA" | "EVENTO" | "HISTORIA";

  if (tipo === "FEED") {
    if (dados.titulo) {
      throw new AppError(400, "Postagem do tipo FEED não pode ter título");
    }
    if (dados.conteudo.length < 10 || dados.conteudo.length > 1000) {
      throw new AppError(400, "Postagem do tipo FEED deve ter entre 10 e 1000 caracteres");
    }
  } else if (tipo === "DUVIDA") {
    if (!dados.titulo) {
      throw new AppError(400, "Postagem do tipo DUVIDA deve ter título");
    }
    if (dados.titulo.length < 8 || dados.titulo.length > 120) {
      throw new AppError(400, "Postagem do tipo DUVIDA título deve ter entre 8 e 120 caracteres");
    }
    if (dados.conteudo && dados.conteudo.length > 500) {
      throw new AppError(400, "Postagem do tipo DUVIDA conteúdo deve ter no máximo 500 caracteres");
    }
  } else if (tipo === "EVENTO") {
    if (!dados.titulo) {
      throw new AppError(400, "Postagem do tipo EVENTO deve ter título");
    }
    if (dados.titulo.length < 5 || dados.titulo.length > 80) {
      throw new AppError(400, "Postagem do tipo EVENTO título deve ter entre 5 e 80 caracteres");
    }
    if (!dados.dataEvento) {
      throw new AppError(400, "Postagem do tipo EVENTO deve ter dataEvento");
    }
    const dataEvento = new Date(dados.dataEvento);
    if (dataEvento <= new Date()) {
      throw new AppError(400, "dataEvento deve ser no futuro");
    }
    if (dados.conteudo && dados.conteudo.length > 500) {
      throw new AppError(400, "Postagem do tipo EVENTO conteúdo deve ter no máximo 500 caracteres");
    }
  } else if (tipo === "HISTORIA") {
    if (!dados.titulo) {
      throw new AppError(400, "Postagem do tipo HISTORIA deve ter título");
    }
    if (dados.titulo.length < 5 || dados.titulo.length > 80) {
      throw new AppError(400, "Postagem do tipo HISTORIA título deve ter entre 5 e 80 caracteres");
    }
    if (dados.conteudo.length < 20 || dados.conteudo.length > 1000) {
      throw new AppError(400, "Postagem do tipo HISTORIA conteúdo deve ter entre 20 e 1000 caracteres");
    }
  }

  const tagsValidas: string[] = dados.tags || [];
  const enumTags = ["DOACOES", "EMPREGOS", "EVENTOS", "MINI_CURSOS"] as const;
  for (const tag of tagsValidas) {
    if (!enumTags.includes(tag as any)) {
      throw new AppError(400, `Tag inválida: ${tag}`);
    }
  }
  if (tagsValidas.length > 3) {
    throw new AppError(400, "Máximo de 3 tags por postagem");
  }
  if (new Set(tagsValidas).size !== tagsValidas.length) {
    throw new AppError(400, "Tags não podem ter repetição");
  }

  const postagem = await prisma.postagem.create({
    data: {
      tipo: dados.tipo,
      titulo: dados.titulo,
      conteudo: dados.conteudo,
      tags: tagsValidas,
      dataEvento: dados.dataEvento ? new Date(dados.dataEvento) : null,
      autorId,
    },
  });

  return postagem;
}

export async function listarPostagens(filters: {
  tipo?: string;
  tag?: string;
  busca?: string;
  limit?: number;
  cursor?: string;
}) {
  const where: any = {};

  if (filters.tipo) {
    where.tipo = filters.tipo;
  }

  if (filters.tag) {
    where.tags = {
      hasSome: filters.tag,
    };
  }

  if (filters.busca) {
    where.OR = [
      { titulo: { contains: filters.busca, mode: "insensitive" } },
      { conteudo: { contains: filters.busca, mode: "insensitive" } },
    ];
  }

  const take = filters.limit ? Math.min(filters.limit, 50) : 20;

  const postagens = await prisma.postagem.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take,
    include: {
      autor: {
        select: {
          id: true,
          nome: true,
          foto: true,
        },
      },
    },
  });

  return {
    postagens,
  };
}

export async function obterPostagem(id: string) {
  const postagem = await prisma.postagem.findUnique({
    where: { id },
    include: {
      autor: {
        select: {
          id: true,
          nome: true,
          foto: true,
        },
      },
    },
  });

  if (!postagem) {
    throw new AppError(404, "Postagem não encontrada");
  }

  return postagem;
}

export async function deletarPostagem(id: string, autorId: string) {
  const postagem = await prisma.postagem.findUnique({
    where: { id },
  });

  if (!postagem) {
    throw new AppError(404, "Postagem não encontrada");
  }

  if (postagem.autorId !== autorId) {
    throw new AppError(403, "Somente o autor pode excluir a postagem");
  }

  await prisma.postagem.delete({
    where: { id },
  });

  return { message: "Postagem excluída com sucesso" };
}