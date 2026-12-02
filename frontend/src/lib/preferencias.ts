import { api } from "@/lib/api";
import type { Perfil } from "@/types/user";

// Questionário inicial de preferências (docs/skillmatch_catalogo_e_recomendacoes.md, Seção 12.1).
// As opções espelham backend/src/modules/preferencia/preferencia.catalogo.ts.
export const AREAS = ["Educação", "Tecnologia", "Design e Arte", "Reparos e Serviços Técnicos", "Ainda não sei"] as const;

export const ESPECIALIDADES_POR_AREA: Record<string, readonly string[]> = {
  "Educação": ["Matemática e ciências exatas", "Linguagens e humanidades", "Idiomas", "Ensino e acompanhamento", "Informática e educação digital"],
  "Tecnologia": ["Web front-end", "Back-end", "Mobile e desktop", "Banco de dados", "Infraestrutura e redes", "Dados e automação", "Segurança e qualidade"],
  "Design e Arte": ["Design gráfico", "Interfaces e experiência", "Audiovisual", "Fotografia e produção visual", "Arte e produção manual"],
  "Reparos e Serviços Técnicos": ["Elétrica", "Hidráulica", "Construção e acabamento", "Madeira e móveis", "Equipamentos e manutenção", "Serviços gerais"],
};

export const ATENDIMENTO = ["Presencial", "Remoto", "Na minha região", "Sem preferência"] as const;

// as perguntas se adaptam ao papel (Seção 12.1)
export const objetivosDoPerfil = (perfil: Perfil | null | undefined): string[] =>
  perfil === "Colaborador"
    ? ["Encontrar oportunidades de trabalho", "Conhecer serviços disponíveis", "Explorar possibilidades"]
    : ["Contratar serviços", "Encontrar profissionais", "Conhecer serviços disponíveis", "Explorar possibilidades"];

export type Preferencia = { pulado: boolean; areas: string[]; objetivos: string[]; especialidades: string[]; atendimento: string[] };
export type MinhasPreferencias = { respondido: boolean; preferencia: Preferencia | null };

export const chavePreferencias = (userId: string) => ["preferencias", userId] as const;
export const getPreferencias = () => api.get<MinhasPreferencias>("/preferencias").then((r) => r.data);
export const salvarPreferencias = (dados: { pulado: true } | Omit<Preferencia, "pulado">) =>
  api.put<MinhasPreferencias>("/preferencias", dados).then((r) => r.data);
