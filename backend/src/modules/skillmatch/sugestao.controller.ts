import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import sugestaoService, { type PassoDoCliente } from "./sugestao.service.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  console.error("[skillmatch]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const marcar = (passo: PassoDoCliente) => async (req: Request, res: Response) => {
  try {
    await sugestaoService.marcar(req.userId!, String(req.params.id), passo);
    res.status(204).end();
  } catch (err) { handleError(res, err); }
};

const sugestaoController = {
  listar: async (req: Request, res: Response) => {
    try {
      res.json({ talentos: await sugestaoService.listar(String(req.params.id), req.userId!) });
    } catch (err) { handleError(res, err); }
  },
  convidar: marcar("convidadaEm"),
  dispensar: marcar("dispensadaEm"),
  util: marcar("utilEm"),
};

export default sugestaoController;
