import type { Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../../utils/AppError.js";
import habilidadeService from "./habilidade.service.js";
import { habilidadesDoPerfilSchema, listarHabilidadesSchema } from "./habilidade.schema.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join(".") || "(corpo da requisição)",
      message: issue.message,
    }));
    return res.status(400).json({ error: "Dados inválidos", details });
  }
  console.error("[habilidade]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const habilidadeController = {
  listar: async (req: Request, res: Response) => {
    try {
      const { q } = listarHabilidadesSchema.parse(req.query);
      res.json({ habilidades: await habilidadeService.listar(q) });
    } catch (err) { handleError(res, err); }
  },

  doUsuario: async (req: Request, res: Response) => {
    try {
      res.json({ habilidades: await habilidadeService.doUsuario(req.userId!) });
    } catch (err) { handleError(res, err); }
  },

  trocarDoUsuario: async (req: Request, res: Response) => {
    try {
      const dados = habilidadesDoPerfilSchema.parse(req.body ?? {});
      res.json({ habilidades: await habilidadeService.trocarDoUsuario(req.userId!, dados) });
    } catch (err) { handleError(res, err); }
  },
};

export default habilidadeController;
