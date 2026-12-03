import { Router } from "express";
import empresaController from "../../modules/empresa/empresa.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

// Fase 20B: o painel da empresa. O acesso (perfil Empresa com cadastro completo) é conferido no service.
const empresaRouter = Router();

empresaRouter.use(authenticate);

empresaRouter.get("/resumo", empresaController.resumo);
empresaRouter.get("/talentos", empresaController.talentos);
empresaRouter.get("/pipeline", empresaController.pipeline);
empresaRouter.post("/pipeline", empresaController.salvar);
empresaRouter.patch("/pipeline/:talentoId", empresaController.mudar);
empresaRouter.delete("/pipeline/:talentoId", empresaController.remover);

export default empresaRouter;
