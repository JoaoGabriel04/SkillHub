import { z } from "zod";
import { AppError } from "../../utils/AppError.js";
import { toServicoResposta } from "../servico/servico.service.js";
import { filtroDoBaseline, GRUPO, MAXIMO, VERSAO } from "./baseline.js";
import recomendacaoRepository, { type Passo } from "./recomendacao.repository.js";

const naoEncontrada = () => new AppError("Recomendação não encontrada", 404);

const recomendacaoService = {
  // Só Colaborador (D2). Entregar já é registrar: o que sai daqui fica como "mostrada".
  async listar(userId: string) {
    const usuario = await recomendacaoRepository.usuario(userId);
    if (!usuario) throw new AppError("Usuário não encontrado", 401);
    if (usuario.perfil !== "Colaborador" || !usuario.profileComplete) throw new AppError("As recomendações são para colaboradores", 403);

    const { categorias, motivo } = filtroDoBaseline(usuario.preferencia?.areas ?? []);
    const servicos = await recomendacaoRepository.candidatos(userId, categorias, MAXIMO);
    if (!servicos.length) return [];

    await recomendacaoRepository.registrar(servicos.map((s, i) => ({ userId, servicoId: s.id, versao: VERSAO, grupo: GRUPO, posicao: i + 1, motivo })));
    const registros = new Map((await recomendacaoRepository.doUsuario(userId, servicos.map((s) => s.id))).map((r) => [r.servicoId, r]));
    return servicos.map((s) => ({ recomendacaoId: registros.get(s.id)!.id, motivo: registros.get(s.id)!.motivo, servico: toServicoResposta(s) }));
  },

  // clique e "Não é para mim": só o dono
  async marcar(userId: string, id: string, passo: Extract<Passo, "clicadaEm" | "descartadaEm">) {
    if (!z.uuid().safeParse(id).success) throw naoEncontrada();
    const { count } = await recomendacaoRepository.marcar(id, userId, passo);
    if (count) return;
    const registro = await recomendacaoRepository.dono(id);
    if (!registro) throw naoEncontrada();
    if (registro.userId !== userId) throw new AppError("Esta recomendação é de outra pessoa", 403);
    // já estava marcada: a primeira data fica
  },

  // Chamado DEPOIS de candidatar ou aceitar darem certo (D4). Nunca lança: uma falha no registro da pesquisa não pode
  // impedir uma contratação nem tocar no fluxo de créditos.
  async registrarPasso(userId: string, servicoId: string, passo: Extract<Passo, "candidatouEm" | "aceitaEm">) {
    try {
      await recomendacaoRepository.marcarPorServico(userId, servicoId, passo);
    } catch (err) {
      console.error("[recomendacao] falha ao registrar", passo, err);
    }
  },
};

export default recomendacaoService;
