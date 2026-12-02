// Opções do questionário (docs/skillmatch_catalogo_e_recomendacoes.md, Seção 12.1). As especialidades são os grupos
// do catálogo (Seções 3.1 a 3.4); a lista de habilidades em si é da Fase 21A. Espelhado em frontend/src/lib/preferencias.ts.
export const AREAS = ["Educação", "Tecnologia", "Design e Arte", "Reparos e Serviços Técnicos", "Ainda não sei"] as const;

export const OBJETIVOS = [
  "Contratar serviços",
  "Encontrar profissionais",
  "Encontrar oportunidades de trabalho",
  "Conhecer serviços disponíveis",
  "Explorar possibilidades",
] as const;

export const ESPECIALIDADES_POR_AREA: Record<string, readonly string[]> = {
  "Educação": ["Matemática e ciências exatas", "Linguagens e humanidades", "Idiomas", "Ensino e acompanhamento", "Informática e educação digital"],
  "Tecnologia": ["Web front-end", "Back-end", "Mobile e desktop", "Banco de dados", "Infraestrutura e redes", "Dados e automação", "Segurança e qualidade"],
  "Design e Arte": ["Design gráfico", "Interfaces e experiência", "Audiovisual", "Fotografia e produção visual", "Arte e produção manual"],
  "Reparos e Serviços Técnicos": ["Elétrica", "Hidráulica", "Construção e acabamento", "Madeira e móveis", "Equipamentos e manutenção", "Serviços gerais"],
};

export const ATENDIMENTO = ["Presencial", "Remoto", "Na minha região", "Sem preferência"] as const;

export const ESPECIALIDADES = Object.values(ESPECIALIDADES_POR_AREA).flat();
