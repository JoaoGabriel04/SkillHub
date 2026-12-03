import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import recomendacaoService from "./recomendacao.service.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  console.error("[recomendacao]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const marcar = (passo: "clicadaEm" | "descartadaEm" | "utilEm") => async (req: Request, res: Response) => {
  try {
    await recomendacaoService.marcar(req.userId!, String(req.params.id), passo);
    res.status(204).end();
  } catch (err) { handleError(res, err); }
};

const recomendacaoController = {
  listar: async (req: Request, res: Response) => {
    try {
      res.json(await recomendacaoService.listar(req.userId!));
    } catch (err) { handleError(res, err); }
  },
  clique: marcar("clicadaEm"),
  descartar: marcar("descartadaEm"),
  util: marcar("utilEm"),
};

export default recomendacaoController;
