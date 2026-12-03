import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import usuarioService from "./usuario.service.js";
import { z } from "zod";

const listarSchema = z.object({ limit: z.coerce.number().int().min(1).max(50).default(20), cursor: z.uuid().optional() });

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  console.error("[usuario]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const usuarioController = {
  colaboradores: async (req: Request, res: Response) => {
    try {
      const filtros = listarSchema.safeParse(req.query);
      if (!filtros.success) return res.status(400).json({ error: "Dados inválidos" });
      res.json(await usuarioService.colaboradores(filtros.data.limit, filtros.data.cursor));
    } catch (err) { handleError(res, err); }
  },

  resumo: async (req: Request, res: Response) => {
    try {
      res.json(await usuarioService.resumo(String(req.params.id)));
    } catch (err) { handleError(res, err); }
  },
};

export default usuarioController;
