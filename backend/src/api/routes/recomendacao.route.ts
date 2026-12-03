import { Router } from "express";
import recomendacaoController from "../../modules/recomendacao/recomendacao.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

// SkillMatch, Fase 21B
const recomendacaoRouter = Router();

recomendacaoRouter.use(authenticate);

recomendacaoRouter.get("/", recomendacaoController.listar);
recomendacaoRouter.post("/:id/clique", recomendacaoController.clique);
recomendacaoRouter.post("/:id/descartar", recomendacaoController.descartar);
recomendacaoRouter.post("/:id/util", recomendacaoController.util);

export default recomendacaoRouter;
