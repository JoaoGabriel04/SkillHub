import { Router } from "express";
import avaliacaoController from "../../modules/avaliacao/avaliacao.controller.js";
import usuarioController from "../../modules/usuario/usuario.controller.js";
import impactScoreService from "../../modules/impactscore/impactscore.service.js";
import { AppError } from "../../utils/AppError.js";
import { authenticate } from "../../middlewares/authenticate.js";

// Fase 17D: dados públicos de outros usuários. "usuario", e não "user", para não se confundir
// com o módulo user (a conta do próprio usuário, /user), que não é tocado.
const usuarioRouter = Router();

usuarioRouter.use(authenticate);

usuarioRouter.get("/colaboradores", usuarioController.colaboradores); // Fase 19B
usuarioRouter.get("/:id/resumo", usuarioController.resumo);
usuarioRouter.get("/:id/avaliacoes", avaliacaoController.doUsuario);
// Fase 22: ImpactScore (Express 5 leva a rejeição ao tratador abaixo)
usuarioRouter.get("/:id/impactscore", async (req, res) => {
  try {
    res.json(await impactScoreService.doUsuario(String(req.params.id), req.userId!));
  } catch (err) {
    if (err instanceof AppError) return res.status(err.statusCode).json({ error: err.message });
    console.error("[impactscore]", err);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

export default usuarioRouter;
