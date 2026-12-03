import { api } from "@/lib/api";

// Listagem de colaboradores (Fase 19B)
export type Colaborador = {
  id: string;
  fullName: string;
  urlPhoto: string | null;
  cidade: string | null;
  qualidades: string[];
  media: number | null;
  avaliacoes: number;
};

export const chaveColaboradores = "colaboradores" as const;
export const getColaboradores = () =>
  api.get<{ colaboradores: Colaborador[] }>("/usuarios/colaboradores", { params: { limit: 8 } }).then((r) => r.data.colaboradores);
