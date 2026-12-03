import { api } from "@/lib/api";
import type { Servico } from "@/types/servico";

// SkillMatch, Fase 21B
export type Recomendacao = { recomendacaoId: string; motivo: "AREA_DE_INTERESSE" | "GERAL"; servico: Servico };

export const MOTIVO: Record<Recomendacao["motivo"], string> = {
  AREA_DE_INTERESSE: "Da sua área de interesse",
  GERAL: "Recente na plataforma",
};

export const chaveRecomendacoes = (userId: string) => ["recomendacoes", userId] as const;
export const getRecomendacoes = () => api.get<{ recomendacoes: Recomendacao[] }>("/recomendacoes").then((r) => r.data.recomendacoes);
export const registrarClique = (id: string) => api.post(`/recomendacoes/${id}/clique`);
export const descartarRecomendacao = (id: string) => api.post(`/recomendacoes/${id}/descartar`);
