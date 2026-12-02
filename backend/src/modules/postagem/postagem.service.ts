import type { Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { toAutorResumo } from "../../utils/autorResumo.js";
import { API_DO_TIPO, ROTULO_TAG, tagDoRotulo, TIPO_DA_API } from "./postagem.map.js";
import postagemRepository, { type PostagemComAutor } from "./postagem.repository.js";
import type { CriarPostagemInput, ListarPostagensInput } from "./postagem.schema.js";

const LIMITE_DIARIO = 10;
const naoEncontrada = () => new AppError("Postagem não encontrada", 404);
// só Colaborador e Empresa criam evento (Seção 6, decisão 1)
const PERFIS_DE_EVENTO = ["Colaborador", "Empresa"];

const toResposta = (p: PostagemComAutor, usuarioId: string) => ({
  id: p.id,
  tipo: API_DO_TIPO[p.tipo],
  titulo: p.titulo,
  conteudo: p.conteudo,
  tags: p.tags.map((t) => ROTULO_TAG[t]),
  dataEvento: p.dataEvento?.toISOString() ?? null,
  createdAt: p.createdAt.toISOString(),
  autor: toAutorResumo(p.autor),
  minha: p.autorId === usuarioId,
});

const postagemService = {
  async criar(usuarioId: string, dados: CriarPostagemInput) {
    const usuario = await postagemRepository.perfil(usuarioId);
    if (!usuario) throw new AppError("Usuário não encontrado", 401);
    if (!usuario.profileComplete) throw new AppError("Complete seu perfil para publicar", 403);
    if (dados.tipo === "evento" && !PERFIS_DE_EVENTO.includes(usuario.perfil ?? ""))
      throw new AppError("Só colaboradores e empresas publicam eventos", 403);

    const criada = await postagemRepository.criarComLimite(usuarioId, LIMITE_DIARIO, new Date(Date.now() - 24 * 3_600_000), {
      tipo: TIPO_DA_API[dados.tipo],
      titulo: dados.titulo ?? null,
      conteudo: dados.conteudo,
      tags: dados.tags.map(tagDoRotulo),
      dataEvento: dados.tipo === "evento" ? dados.dataEvento : null,
      autorId: usuarioId,
    });
    if (!criada) throw new AppError(`Limite de ${LIMITE_DIARIO} postagens a cada 24 horas atingido`, 429);
    return toResposta(criada, usuarioId);
  },

  async listar(usuarioId: string, { tipo, tag, busca, limit, cursor }: ListarPostagensInput) {
    const e: Prisma.PostagemWhereInput[] = [
      // evento que já passou não aparece (começo do dia de hoje, em UTC)
      { OR: [{ tipo: { not: "EVENTO" } }, { dataEvento: { gte: new Date(new Date().toISOString().slice(0, 10)) } }] },
    ];
    if (tipo) e.push({ tipo: TIPO_DA_API[tipo] });
    if (tag) e.push({ tags: { has: tagDoRotulo(tag) } });
    if (busca) e.push({ OR: [{ titulo: { contains: busca, mode: "insensitive" } }, { conteudo: { contains: busca, mode: "insensitive" } }] });

    const ordem: Prisma.PostagemOrderByWithRelationInput[] =
      tipo === "evento" ? [{ dataEvento: "asc" }, { id: "asc" }] : [{ createdAt: "desc" }, { id: "desc" }];
    const linhas = await postagemRepository.listar({ AND: e }, ordem, limit, cursor);
    const pagina = linhas.slice(0, limit);
    return { postagens: pagina.map((p) => toResposta(p, usuarioId)), nextCursor: linhas.length > limit ? pagina[pagina.length - 1].id : null };
  },

  async obter(usuarioId: string, id: string) {
    const p = await postagemRepository.buscar(id);
    if (!p) throw naoEncontrada();
    return toResposta(p, usuarioId);
  },

  async excluir(usuarioId: string, id: string) {
    const { count } = await postagemRepository.excluirDoAutor(id, usuarioId);
    if (count === 0) {
      if (!(await postagemRepository.buscar(id))) throw naoEncontrada();
      throw new AppError("Só quem publicou pode excluir", 403);
    }
  },
};

export default postagemService;
