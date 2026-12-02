import { Router } from "express";
import preferenciaController from "../../modules/preferencia/preferencia.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

const preferenciaRouter = Router();

preferenciaRouter.use(authenticate);

// sempre as do próprio usuário (vem do token, nunca do corpo ou da URL)
preferenciaRouter.get("/", preferenciaController.minhas);
preferenciaRouter.put("/", preferenciaController.salvar);

export default preferenciaRouter;
