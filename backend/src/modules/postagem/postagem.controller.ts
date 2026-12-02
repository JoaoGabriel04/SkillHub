import type { Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../../utils/AppError.js";
import postagemService from "./postagem.service.js";
import { criarPostagemSchema, listarPostagensSchema } from "./postagem.schema.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({ field: issue.path.join(".") || "(corpo da requisição)", message: issue.message }));
    return res.status(400).json({ error: "Dados inválidos", details });
  }
  console.error("[postagem]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const postagemController = {
  criar: async (req: Request, res: Response) => {
    try {
      res.status(201).json({ postagem: await postagemService.criar(req.userId!, criarPostagemSchema.parse(req.body ?? {})) });
    } catch (err) { handleError(res, err); }
  },

  listar: async (req: Request, res: Response) => {
    try {
      res.json(await postagemService.listar(req.userId!, listarPostagensSchema.parse(req.query)));
    } catch (err) { handleError(res, err); }
  },

  obter: async (req: Request, res: Response) => {
    try {
      res.json({ postagem: await postagemService.obter(req.userId!, String(req.params.id)) });
    } catch (err) { handleError(res, err); }
  },

  excluir: async (req: Request, res: Response) => {
    try {
      await postagemService.excluir(req.userId!, String(req.params.id));
      res.status(204).end();
    } catch (err) { handleError(res, err); }
  },
};

export default postagemController;
