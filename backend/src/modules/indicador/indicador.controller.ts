import type { Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../../utils/AppError.js";
import indicadorService from "./indicador.service.js";
import { indicadoresQuerySchema } from "./indicador.schema.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join(".") || "(corpo da requisição)",
      message: issue.message,
    }));
    return res.status(400).json({ error: "Dados inválidos", details });
  }
  console.error("[indicador]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const indicadorController = {
  // sempre 200: a tela usa para decidir se mostra o item do menu
  acesso: async (req: Request, res: Response) => {
    try {
      res.json({ permitido: await indicadorService.permitido(req.userId!) });
    } catch (err) { handleError(res, err); }
  },

  painel: async (req: Request, res: Response) => {
    try {
      res.json(await indicadorService.painel(req.userId!, indicadoresQuerySchema.parse(req.query)));
    } catch (err) { handleError(res, err); }
  },
};

export default indicadorController;
