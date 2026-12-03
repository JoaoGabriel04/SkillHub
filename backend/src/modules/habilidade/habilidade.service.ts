import type { CategoriaServico, TipoHabilidade } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { ROTULO_CATEGORIA } from "../servico/categoria.map.js";
import habilidadeRepository from "./habilidade.repository.js";
import type { HabilidadesDoPedidoInput, HabilidadesDoPerfilInput } from "./habilidade.schema.js";

type Linha = { id: string; nome: string; tipo: TipoHabilidade; categoria: CategoriaServico | null; area: string };
const resposta = (h: Linha) => ({ id: h.id, nome: h.nome, tipo: h.tipo, categoria: h.categoria ? ROTULO_CATEGORIA[h.categoria] : null, area: h.area });

// todas precisam existir no catálogo e estar ativas; devolve o tipo de cada uma
async function conferir(ids: string[]) {
  const achadas = new Map((ids.length ? await habilidadeRepository.ativas(ids) : []).map((h) => [h.id, h.tipo]));
  if (achadas.size !== ids.length) throw new AppError("Há uma habilidade que não está no catálogo", 400);
  return achadas;
}

const habilidadeService = {
  listar: async (q?: string) => (await habilidadeRepository.listar(q || undefined)).map(resposta),

  doUsuario: async (userId: string) =>
    (await habilidadeRepository.doUsuario(userId)).map((l) => ({ ...resposta(l.habilidade), nivel: l.nivel, anos: l.anos, verificacao: l.verificacao })),

  // o catálogo de habilidades no perfil é do colaborador (talento)
  trocarDoUsuario: async (userId: string, { habilidades }: HabilidadesDoPerfilInput) => {
    const usuario = await habilidadeRepository.perfil(userId);
    if (!usuario) throw new AppError("Usuário não encontrado", 401);
    if (usuario.perfil !== "Colaborador") throw new AppError("As habilidades são do perfil de colaborador", 403);
    await conferir(habilidades.map((h) => h.habilidadeId));
    await habilidadeRepository.trocarDoUsuario(userId, habilidades);
    return habilidadeService.doUsuario(userId);
  },

  // regra 6 da Seção 9 do catálogo (D4): comportamental é sempre desejável, nunca obrigatória
  conferirDoPedido: async (habilidades: HabilidadesDoPedidoInput) => {
    const tipos = await conferir(habilidades.map((h) => h.habilidadeId));
    if (habilidades.some((h) => h.obrigatoria && tipos.get(h.habilidadeId) === "COMPORTAMENTAL"))
      throw new AppError("Competência comportamental não pode ser obrigatória", 400);
  },
};

export default habilidadeService;
