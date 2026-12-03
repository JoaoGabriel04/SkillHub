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
    const pessoa = ehContaPlataforma(id) ? null : await usuarioRepository.buscar(id);
    if (!pessoa) throw new AppError("Usuário não encontrado", 404);
    const [colaboracoes, avaliacoes] = await Promise.all([usuarioRepository.colaboracoes(id), avaliacaoService.mediaETotal(id)]);
    // Fase 20A: ramo e apresentação só quando a pessoa é Empresa
    const empresa = pessoa.perfil === "Empresa" ? { ramo: pessoa.ramo, sobre: pessoa.sobre } : {};
    return { colaboracoes, ...avaliacoes, ...empresa };
  },
};

export default usuarioService;
