import { api } from "@/lib/api";
import type { Indicador, Painel } from "@/types/indicador";

// Painel de indicadores (Fase 22A)

export const getPainel = (mes: string) => api.get<Painel>("/indicadores", { params: { mes } }).then((r) => r.data);

// Sempre responde 200; a Sidebar usa para decidir se mostra o item "Indicadores"
export const getAcessoIndicadores = () => api.get<{ permitido: boolean }>("/indicadores/acesso").then((r) => r.data.permitido);

const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

// "2026-12" -> "dezembro de 2026"
export const rotuloDoMes = (mes: string) => {
  const [ano, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, m - 1, 15)).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
};

// Soma n meses a um "AAAA-MM" (n pode ser negativo)
export const somarMeses = (mes: string, n: number) => {
  const [ano, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(ano, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

// Mês atual no horário de Brasília (o mesmo corte do servidor)
export const mesAtualBrasilia = () => {
  const d = new Date(Date.now() - 3 * 3_600_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export function formatarValor(valor: number | null, unidade: Indicador["unidade"]) {
  if (valor === null) return "Sem dados";
  switch (unidade) {
    case "%": return `${numero.format(valor)}%`;
    case "horas": return `${numero.format(valor)} h`;
    case "nota": return `${numero.format(valor)} de 5`;
    default: return inteiro.format(valor);
  }
}

export function formatarMeta(meta: number, indicador: Pick<Indicador, "unidade" | "sentido">) {
  const base = formatarValor(meta, indicador.unidade);
  return indicador.sentido === "maximo" ? `abaixo de ${base}` : base;
}

// Quanto da meta já foi (0 a 1), só para a barra. Nos que devem ficar abaixo da meta, a barra mostra o quanto do limite foi usado.
export const progresso = (valor: number | null, meta: number | null) =>
  valor === null || meta === null || meta <= 0 ? 0 : Math.min(1, Math.max(0, valor / meta));
