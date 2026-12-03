import { ehContaPlataforma } from "../../configs/creditos.js";
import { AppError } from "../../utils/AppError.js";
import avaliacaoService from "../avaliacao/avaliacao.service.js";
import usuarioRepository from "./usuario.repository.js";

const usuarioService = {
  async colaboradores(limit: number, cursor?: string) {
    const linhas = await usuarioRepository.colaboradores(limit, cursor);
    const pagina = linhas.slice(0, limit);
    const colaboradores = await Promise.all(
      pagina.map(async ({ competencias, ...u }) => {
        const { media, total } = await avaliacaoService.mediaETotal(u.id);
        return { ...u, qualidades: competencias.slice(0, 3), media, avaliacoes: total };
      })
    );
    return { colaboradores, nextCursor: linhas.length > limit ? pagina[pagina.length - 1].id : null };
  },

  // o resumo público do Perfil: colaborações (pedidos concluídos) e a média e o total das avaliações recebidas
  resumo: async (id: string) => {
    // a conta da plataforma não tem perfil público
    if (ehContaPlataforma(id) || !(await usuarioRepository.existe(id))) throw new AppError("Usuário não encontrado", 404);
    const [colaboracoes, avaliacoes] = await Promise.all([usuarioRepository.colaboracoes(id), avaliacaoService.mediaETotal(id)]);
    return { colaboracoes, ...avaliacoes };
  },
};

export default usuarioService;
