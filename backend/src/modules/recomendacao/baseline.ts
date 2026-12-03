import type { CategoriaServico } from "@prisma/client";

// Baseline "v0" do SkillMatch (Fase 21B): sem pontuação. É o grupo de controle das versões que vierem depois.
// Função pura: das áreas do questionário saem as categorias a buscar e o motivo a registrar.
export const VERSAO = "v0";
export const GRUPO = "CONTROLE";
export const MAXIMO = 10;

const CATEGORIA_DA_AREA: Record<string, CategoriaServico> = {
  "Educação": "EDUCACAO",
  "Tecnologia": "TECNOLOGIA",
  "Design e Arte": "DESIGN_ARTE",
  "Reparos e Serviços Técnicos": "REPAROS",
};

export type Motivo = "AREA_DE_INTERESSE" | "GERAL";

// categorias null: sem área marcada (pulou ou "Ainda não sei"), valem todas, e o motivo diz que é geral
export function filtroDoBaseline(areas: readonly string[]): { categorias: CategoriaServico[] | null; motivo: Motivo } {
  const categorias = areas.map((a) => CATEGORIA_DA_AREA[a]).filter(Boolean);
  return categorias.length ? { categorias, motivo: "AREA_DE_INTERESSE" } : { categorias: null, motivo: "GERAL" };
}
