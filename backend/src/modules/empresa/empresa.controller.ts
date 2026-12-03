import type { Request, Response } from "express";
import { ZodError, z } from "zod";
import { AppError } from "../../utils/AppError.js";
import empresaService from "./empresa.service.js";
import { listarTalentosSchema, mudarSchema, salvarSchema } from "./empresa.schema.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join(".") || "(corpo da requisição)", message: i.message }));
    return res.status(400).json({ error: "Dados inválidos", details });
  }
  console.error("[empresa]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

const tentar = (fn: (req: Request, res: Response) => Promise<unknown>) => async (req: Request, res: Response) => {
  try {
    await fn(req, res);
  } catch (err) {
    handleError(res, err);
  }
};

const idDoTalento = (req: Request) => z.uuid().parse(req.params.talentoId);

const empresaController = {
  resumo: tentar(async (req, res) => res.json(await empresaService.resumo(req.userId!))),
  talentos: tentar(async (req, res) => res.json(await empresaService.talentos(req.userId!, listarTalentosSchema.parse(req.query)))),
  pipeline: tentar(async (req, res) => res.json(await empresaService.pipeline(req.userId!))),
  salvar: tentar(async (req, res) => res.status(201).json(await empresaService.salvar(req.userId!, salvarSchema.parse(req.body ?? {}).talentoId))),
  mudar: tentar(async (req, res) => {
    await empresaService.mudar(req.userId!, idDoTalento(req), mudarSchema.parse(req.body ?? {}));
    res.status(204).end();
  }),
  remover: tentar(async (req, res) => {
    await empresaService.remover(req.userId!, idDoTalento(req));
    res.status(204).end();
  }),
};

export default empresaController;
