import { api } from "@/lib/api";
import type { Servico } from "@/types/servico";

// SkillMatch: o lado do talento (pedidos recomendados e convites) e o do cliente (talentos que podem atender)
export type Recomendacao = { recomendacaoId: string; motivo: string; motivos: string[]; util: boolean; servico: Servico };
export type Convite = { sugestaoId: string; servico: Servico };
export type ParaVoceResposta = { recomendacoes: Recomendacao[]; convites: Convite[] };

export type Sugestao = {
  sugestaoId: string;
  motivos: string[];
  convidado: boolean;
  util: boolean;
  impactScore: number | null;
  talento: { id: string; fullName: string; urlPhoto: string | null; cidade: string | null; habilidades: string[] };
};

// o motivo de cada recomendação, em palavras (documento do catálogo, Seção 17: transparência)
export const MOTIVO: Record<string, string> = {
  AREA_DE_INTERESSE: "Da sua área de interesse",
  GERAL: "Recente na plataforma",
  COMBINA_COM_SUAS_HABILIDADES: "Combina com as suas habilidades",
  MESMO_BAIRRO: "No seu bairro",
  MESMA_CIDADE: "Na sua cidade",
  PRAZO_PROXIMO: "Prazo próximo",
  VALOR_COMPATIVEL: "Valor compatível",
  PESSOAS_PARECIDAS: "Escolhido por perfis parecidos",
};
// os mesmos rótulos, falando do talento para o cliente
export const MOTIVO_DO_TALENTO: Record<string, string> = {
  ...MOTIVO,
  AREA_DE_INTERESSE: "Atua nesta área",
  COMBINA_COM_SUAS_HABILIDADES: "Tem as habilidades pedidas",
  VALOR_COMPATIVEL: "Costuma cobrar até este valor",
  PESSOAS_PARECIDAS: "Contratado por clientes parecidos",
  DISPONIVEL_PARA_O_PRAZO: "Livre para o prazo",
};

export const chaveRecomendacoes = (userId: string) => ["recomendacoes", userId] as const;
export const getRecomendacoes = () => api.get<ParaVoceResposta>("/recomendacoes").then((r) => r.data);
export const registrarClique = (id: string) => api.post(`/recomendacoes/${id}/clique`);
export const descartarRecomendacao = (id: string) => api.post(`/recomendacoes/${id}/descartar`);
export const marcarRecomendacaoUtil = (id: string) => api.post(`/recomendacoes/${id}/util`);

export const chaveSugestoes = (servicoId: string) => ["sugestoes", servicoId] as const;
export const getSugestoes = (servicoId: string) => api.get<{ talentos: Sugestao[] }>(`/servicos/${servicoId}/talentos`).then((r) => r.data.talentos);
export const marcarSugestao = (id: string, acao: "convidar" | "dispensar" | "util") => api.post(`/sugestoes/${id}/${acao}`);
