import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { criarPostagem, listarPostagens, obterPostagem, deletarPostagem } from "./postagem.service.js";

export async function handleCriarPostagem(req: Request, res: Response) {
  try {
    const autorId = req.userId!;
    const postagem = await criarPostagem(autorId, req.body);
    return res.status(201).json(postagem);
  } catch (error: any) {
    const status = error.status || 500;
    const message = error.message || "Erro ao criar postagem";
    return res.status(status).json({ error: message });
  }
}

export async function handleListarPostagens(req: Request, res: Response) {
  try {
    const result = await listarPostagens({
      tipo: req.query.tipo as string,
      tag: typeof req.query.tag === "string" ? req.query.tag : undefined,
      busca: req.query.busca as string,
      limit: Number(req.query.limit),
      cursor: req.query.cursor as string,
    });
    return res.json(result);
  } catch (error: any) {
    return res.status(500).json({ error: error.message || "Erro ao listar postagens" });
  }
}

export async function handleObterPostagem(req: Request, res: Response) {
  try {
    const postagem = await obterPostagem(req.params.id);
    return res.json(postagem);
  } catch (error: any) {
    const status = error.status || 500;
    return res.status(status).json({ error: error.message });
  }
}

export async function handleDeletarPostagem(req: Request, res: Response) {
  try {
    const result = await deletarPostagem(req.params.id, req.userId!);
    return res.json(result);
  } catch (error: any) {
    const status = error.status || 500;
    return res.status(status).json({ error: error.message });
  }
}