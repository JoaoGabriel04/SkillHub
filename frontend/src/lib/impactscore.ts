import { api } from "@/lib/api";
import { formatMedia } from "@/lib/avaliacoes";

// ImpactScore (Fase 22). "detalhe" só vem para o dono.
export type ImpactScore = {
  versao: string;
  nota: number | null;
  novoTalento: boolean;
  avaliacoes: number;
  detalhe?: { tecnica: number | null; comportamental: number | null; volume: number; interacoes: number };
};

export const rotuloImpactScore = (s: Pick<ImpactScore, "nota">) => (s.nota === null ? "Novo talento" : formatMedia(s.nota));
export const chaveImpactScore = (usuarioId: string) => ["impactscore", usuarioId] as const;
export const getImpactScore = (usuarioId: string) => api.get<ImpactScore>(`/usuarios/${usuarioId}/impactscore`).then((r) => r.data);
