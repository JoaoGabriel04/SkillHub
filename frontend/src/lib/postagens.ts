import { api } from "@/lib/api";
import type { AutorResumo } from "@/types/servico";

// Cliente da Comunidade (Fase 19A)
export const TAGS_COMUNIDADE = ["Doações", "Empregos", "Eventos", "Mini Cursos"] as const;
export type TagComunidade = (typeof TAGS_COMUNIDADE)[number];
export type TipoPostagem = "feed" | "duvida" | "evento" | "historia";

export type Postagem = {
  id: string;
  tipo: TipoPostagem;
  titulo: string | null;
  conteudo: string;
  tags: TagComunidade[];
  dataEvento: string | null; // ISO, só para evento
  createdAt: string;
  autor: AutorResumo;
  minha: boolean;
};

export type PaginaPostagens = { postagens: Postagem[]; nextCursor: string | null };

export type NovaPostagem = {
  tipo: TipoPostagem;
  titulo?: string;
  conteudo: string;
  dataEvento?: string; // "AAAA-MM-DD"
  tags: TagComunidade[];
};

export const getPostagens = (filtros: { busca?: string; tag?: TagComunidade | null; cursor?: string | null }) =>
  api
    .get<PaginaPostagens>("/postagens", {
      params: { limit: 30, ...(filtros.busca && { busca: filtros.busca }), ...(filtros.tag && { tag: filtros.tag }), ...(filtros.cursor && { cursor: filtros.cursor }) },
    })
    .then((r) => r.data);

export const criarPostagem = (dados: NovaPostagem) => api.post<{ postagem: Postagem }>("/postagens", dados).then((r) => r.data.postagem);

export const excluirPostagem = (id: string) => api.delete(`/postagens/${id}`);

// Fase 19B: os próximos eventos, do mais perto para o mais distante
export const chaveProximosEventos = "proximos-eventos" as const;
export const getProximosEventos = () =>
  api.get<PaginaPostagens>("/postagens", { params: { tipo: "evento", limit: 3 } }).then((r) => r.data.postagens);
