import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import {
  handleCriarPostagem,
  handleListarPostagens,
  handleObterPostagem,
  handleDeletarPostagem,
} from "../../modules/postagem/postagem.controller.js";

const router = Router();

router.use(authenticate); // todas as rotas exigem login (comunidade é só logado)

router.post("/", handleCriarPostagem);
router.get("/", handleListarPostagens);
router.get("/:id", handleObterPostagem);
router.delete("/:id", handleDeletarPostagem);

export default router;