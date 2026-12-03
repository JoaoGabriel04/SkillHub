import { Router } from "express";
import sugestaoController from "../../modules/skillmatch/sugestao.controller.js";
import { authenticate } from "../../middlewares/authenticate.js";

// SkillMatch, lado do cliente (Fase 21D)
const sugestaoRouter = Router();

sugestaoRouter.use(authenticate);

sugestaoRouter.post("/:id/convidar", sugestaoController.convidar);
sugestaoRouter.post("/:id/dispensar", sugestaoController.dispensar);
sugestaoRouter.post("/:id/util", sugestaoController.util);

export default sugestaoRouter;
