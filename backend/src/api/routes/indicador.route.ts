import { Router } from "express";
import indicadorController from "../../modules/indicador/indicador.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

const indicadorRouter = Router();

indicadorRouter.use(authenticate);

indicadorRouter.get("/acesso", indicadorController.acesso);
indicadorRouter.get("/", indicadorController.painel);

export default indicadorRouter;
