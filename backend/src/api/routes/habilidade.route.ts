import { Router } from "express";
import habilidadeController from "../../modules/habilidade/habilidade.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

const habilidadeRouter = Router();

habilidadeRouter.use(authenticate);

// catálogo padronizado (Fase 21A), com busca por nome ou sinônimo
habilidadeRouter.get("/", habilidadeController.listar);

export default habilidadeRouter;
