import type { Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../../utils/AppError.js";
import preferenciaRepository from "./preferencia.repository.js";
import { salvarPreferenciasSchema } from "./preferencia.schema.js";

function handleError(res: Response, err: unknown) {
  if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({ field: issue.path.join(".") || "(corpo da requisição)", message: issue.message }));
    return res.status(400).json({ error: "Dados inválidos", details });
  }
  console.error("[preferencia]", err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

// conta que não existe mais: 401, como no módulo user (o front encerra a sessão)
async function exigirUsuario(id: string) {
  if (!(await preferenciaRepository.usuarioExiste(id))) throw new AppError("Usuário não encontrado", 401);
}

const preferenciaController = {
  // respondido: já viu o questionário (respondeu ou pulou)
  minhas: async (req: Request, res: Response) => {
    try {
      await exigirUsuario(req.userId!);
      const preferencia = await preferenciaRepository.buscar(req.userId!);
      res.json({ respondido: preferencia !== null, preferencia });
    } catch (err) { handleError(res, err); }
  },

  salvar: async (req: Request, res: Response) => {
    try {
      const dados = salvarPreferenciasSchema.parse(req.body ?? {});
      await exigirUsuario(req.userId!);
      const vazio = { areas: [], objetivos: [], especialidades: [], atendimento: [] };
      const preferencia = await preferenciaRepository.salvar(
        req.userId!,
        dados.pulado === true ? { pulado: true, ...vazio } : { pulado: false, areas: dados.areas, objetivos: dados.objetivos, especialidades: dados.especialidades, atendimento: dados.atendimento }
      );
      res.json({ respondido: true, preferencia });
    } catch (err) { handleError(res, err); }
  },
};

export default preferenciaController;
