import { api } from "@/lib/api";
import type { CategoriaServico } from "@/types/servico";

// Catálogo padronizado de habilidades (Fase 21A)
export type TipoHabilidade = "TECNICA" | "COMPORTAMENTAL";
export type Habilidade = { id: string; nome: string; tipo: TipoHabilidade; categoria: CategoriaServico | null; area: string };
export type MinhaHabilidade = Habilidade & { nivel: number; anos: number | null; verificacao: string };

export const NIVEIS = ["Iniciante", "Intermediário", "Avançado", "Especialista"] as const;
export const rotuloNivel = (nivel: number) => NIVEIS[nivel - 1] ?? "";
export const MAXIMO_NO_PERFIL = 20;
export const MAXIMO_NO_PEDIDO = 8;

export const chaveCatalogo = (q: string) => ["habilidades", q] as const;
export const getCatalogo = (q: string) =>
  api.get<{ habilidades: Habilidade[] }>("/habilidades", { params: q ? { q } : {} }).then((r) => r.data.habilidades);

export const chaveMinhasHabilidades = (userId: string) => ["minhas-habilidades", userId] as const;
export const getMinhasHabilidades = () => api.get<{ habilidades: MinhaHabilidade[] }>("/user/habilidades").then((r) => r.data.habilidades);
export const salvarMinhasHabilidades = (habilidades: { habilidadeId: string; nivel: number; anos: number | null }[]) =>
  api.put<{ habilidades: MinhaHabilidade[] }>("/user/habilidades", { habilidades }).then((r) => r.data.habilidades);
