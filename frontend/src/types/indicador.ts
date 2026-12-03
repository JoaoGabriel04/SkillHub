// Painel de indicadores (Fase 22A), como GET /indicadores devolve
export type Categoria = "Adesão" | "Engajamento" | "Reputação" | "Matching" | "Impacto social";

export type Indicador = {
  id: string;
  categoria: Categoria;
  nome: string;
  valor: number | null; // null: sem dados no mês
  unidade: "cadastros" | "transações" | "%" | "horas" | "créditos" | "nota";
  meta: number | null;
  sentido: "minimo" | "maximo" | null; // minimo: chegar na meta ou passar; maximo: ficar abaixo dela
  atingida: boolean | null;
  detalhe: string;
};

export type Pendente = { id: string; categoria: Categoria; nome: string; meta: string; motivo: string };

export type Painel = {
  mes: string; // "AAAA-MM"
  periodo: { inicio: string; fim: string };
  geradoEm: string;
  indicadores: Indicador[];
  pendentes: Pendente[];
};
