import { Router } from "express";
import authRouter from "./auth.route.js";
import userRouter from "./user.route.js";
import servicoRouter from "./servico.route.js";
import candidaturaRouter from "./candidatura.route.js";
import creditoRouter from "./credito.route.js";
import usuarioRouter from "./usuario.route.js";
import produtoRouter from "./produto.route.js";
import pedidoRouter from "./pedido.route.js";
import postagemRouter from "./postagem.route.js";
import preferenciaRouter from "./preferencia.route.js";
import recomendacaoRouter from "./recomendacao.route.js";
import habilidadeRouter from "./habilidade.route.js";
import sugestaoRouter from "./sugestao.route.js";
import empresaRouter from "./empresa.route.js";
import indicadorRouter from "./indicador.route.js";

const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/user", userRouter);
apiRouter.use("/servicos", servicoRouter);
apiRouter.use("/candidaturas", candidaturaRouter);
apiRouter.use("/creditos", creditoRouter);
apiRouter.use("/usuarios", usuarioRouter);
apiRouter.use("/produtos", produtoRouter);
apiRouter.use("/pedidos", pedidoRouter);
apiRouter.use("/postagens", postagemRouter);
apiRouter.use("/preferencias", preferenciaRouter);
apiRouter.use("/recomendacoes", recomendacaoRouter);
apiRouter.use("/habilidades", habilidadeRouter);
apiRouter.use("/sugestoes", sugestaoRouter);
apiRouter.use("/empresa", empresaRouter);
apiRouter.use("/indicadores", indicadorRouter);

export default apiRouter;
