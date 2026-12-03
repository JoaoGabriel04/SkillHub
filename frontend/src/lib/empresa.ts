import { api } from "@/lib/api";

// Cliente do painel da empresa (Fase 20B)
export type Etapa = "INTERESSE" | "CONVERSANDO" | "CONTRATADO" | "DESCARTADO";

export const ETAPAS: { valor: Etapa; rotulo: string }[] = [
  { valor: "INTERESSE", rotulo: "Interesse" },
  { valor: "CONVERSANDO", rotulo: "Conversando" },
  { valor: "CONTRATADO", rotulo: "Contratado" },
  { valor: "DESCARTADO", rotulo: "Descartado" },
];

export type CartaoTalento = {
  id: string;
  fullName: string;
  urlPhoto: string | null;
  cidade: string | null;
  qualidades: string[];
  media: number | null;
  avaliacoes: number;
  concluidos: number;
  novo: boolean;
};

export type ResumoEmpresa = {
  pedidos: { abertos: number; emAndamento: number; concluidos: number; cancelados: number };
  contratacoes: number;
  mes: { pagoEmServicos: number; pagoEmProdutos: number };
};

export type FiltrosTalentos = { qualidade: string; cidade: string; notaMinima: string; somenteNovos: boolean; ordem: "recentes" | "media" };

export type PaginaTalentos = { talentos: (CartaoTalento & { etapa: Etapa | null })[]; nextCursor: string | null };

export type ItemPipeline = {
  talento: CartaoTalento;
  etapa: Etapa;
  nota: string | null;
  historico: {
    pedidos: number;
    avaliacoes: { id: string; de: "EMPRESA" | "TALENTO"; nota: number; comentario: string | null; createdAt: string }[];
  };
};

export const chaveResumoEmpresa = "empresa/resumo" as const;
export const getResumoEmpresa = () => api.get<ResumoEmpresa>("/empresa/resumo").then((r) => r.data);

export const getTalentos = (f: FiltrosTalentos, cursor: string | null) =>
  api
    .get<PaginaTalentos>("/empresa/talentos", {
      params: {
        ...(f.qualidade.trim() && { qualidade: f.qualidade.trim() }),
        ...(f.cidade.trim() && { cidade: f.cidade.trim() }),
        ...(f.notaMinima && { notaMinima: f.notaMinima }),
        ...(f.somenteNovos && { somenteNovos: "true" }),
        ordem: f.ordem,
        limit: 12,
        ...(cursor && { cursor }),
      },
    })
    .then((r) => r.data);

export const chavePipeline = "empresa/pipeline" as const;
export const getPipeline = () => api.get<{ limite: number; itens: ItemPipeline[] }>("/empresa/pipeline").then((r) => r.data);

export const salvarTalento = (talentoId: string) => api.post("/empresa/pipeline", { talentoId });
export const mudarTalento = (talentoId: string, dados: { etapa?: Etapa; nota?: string | null }) => api.patch(`/empresa/pipeline/${talentoId}`, dados);
export const removerTalento = (talentoId: string) => api.delete(`/empresa/pipeline/${talentoId}`);
