import type { TagComunica, TipoPostagem } from "@prisma/client";

// A API fala nos rótulos e tipos que o frontend usa; o banco guarda o enum. Único mapa dos dois (Fase 19A).
export const TIPO_DA_API = { feed: "FEED", duvida: "DUVIDA", evento: "EVENTO", historia: "HISTORIA" } as const satisfies Record<string, TipoPostagem>;
export type TipoApi = keyof typeof TIPO_DA_API;
export const TIPOS_API = Object.keys(TIPO_DA_API) as [TipoApi, ...TipoApi[]];
export const API_DO_TIPO = { FEED: "feed", DUVIDA: "duvida", EVENTO: "evento", HISTORIA: "historia" } as const satisfies Record<TipoPostagem, TipoApi>;

export const ROTULO_TAG = { DOACOES: "Doações", EMPREGOS: "Empregos", EVENTOS: "Eventos", MINI_CURSOS: "Mini Cursos" } as const satisfies Record<TagComunica, string>;
export type RotuloTag = (typeof ROTULO_TAG)[TagComunica];
export const ROTULOS_TAG = Object.values(ROTULO_TAG) as [RotuloTag, ...RotuloTag[]];
export const tagDoRotulo = (rotulo: RotuloTag) => (Object.keys(ROTULO_TAG) as TagComunica[]).find((t) => ROTULO_TAG[t] === rotulo)!;
