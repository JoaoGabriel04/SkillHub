import { Router } from "express";
import postagemController from "../../modules/postagem/postagem.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

// Comunidade (Fase 19A): só para quem está logado
const postagemRouter = Router();

postagemRouter.use(authenticate);

postagemRouter.post("/", postagemController.criar);
postagemRouter.get("/", postagemController.listar);
postagemRouter.get("/:id", postagemController.obter);
postagemRouter.delete("/:id", postagemController.excluir);

export default postagemRouter;
