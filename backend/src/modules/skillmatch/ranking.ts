// SkillMatch v1.0 (Fase 21C): monta a lista de cada lado a partir dos dados já lidos. Funções puras.
import {
  colaborativo,
  conteudo,
  custo,
  geofencing,
  motivos,
  pontuar,
  urgencia,
  type Componentes,
  type HabilidadeDaPessoa,
  type HabilidadeDoPedido,
  type Local,
  type Motivo,
} from "./pontuacao.js";

export type Pedido = Local & {
  id: string;
  habilidades: HabilidadeDoPedido[];
  categoria: string;
  remuneracao: number | null;
  prazo: Date | null;
  createdAt: Date;
};

export type Talento = Local & {
  id: string;
  habilidades: (HabilidadeDaPessoa & { categoria: string | null })[];
  areas: string[]; // categorias marcadas no questionário
  valorTipico: number | null; // mediana do que propôs em candidaturas
  emAndamento: number; // pedidos que está executando agora
  createdAt: Date;
};

export type Historico = { interacoes: number; itensPorPessoa: Map<string, Set<string>> };

export type MotivoV1 = Motivo | "DISPONIVEL_PARA_O_PRAZO" | "GERAL";
export type Item = { id: string; pontuacao: number; motivos: MotivoV1[]; componentes: Componentes };

const temArea = (t: Talento, categoria: string) => t.areas.includes(categoria) || t.habilidades.some((h) => h.categoria === categoria);
const faltaObrigatoria = (p: Pedido, t: Talento) =>
  p.habilidades.some((h) => h.obrigatoria && h.tipo === "TECNICA" && !t.habilidades.some((x) => x.habilidadeId === h.habilidadeId));

// quem não declarou habilidades é comparado pela área; com habilidades que não batem, a área vale como alternativa
// próxima (0,2), nunca para compensar uma técnica obrigatória que falta (catálogo, 9.6 e 16)
function conteudoDe(p: Pedido, t: Talento): number {
  const area = temArea(t, p.categoria);
  if (!t.habilidades.length) return area ? 0.5 : 0;
  const c = conteudo(p.habilidades, t.habilidades, area);
  return c === 0 && area && !faltaObrigatoria(p, t) ? 0.2 : c;
}

// itens do colaborativo de um pedido: as habilidades dele ou, sem nenhuma, a categoria
export const itensDoPedido = (p: Pick<Pedido, "habilidades" | "categoria">) =>
  p.habilidades.length ? p.habilidades.map((h) => h.habilidadeId) : [`cat:${p.categoria}`];

const ordenar = (lista: (Item & { createdAt: Date })[], limite: number): Item[] =>
  lista
    .sort((a, b) => b.pontuacao - a.pontuacao || b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id))
    .slice(0, limite)
    .map(({ createdAt: _ignorado, ...item }) => item);

// Lado do talento: quais pedidos mostrar a ele
export function pedidosParaTalento(talento: Talento, pedidos: Pedido[], historico: Historico, agora: Date, limite = 10): Item[] {
  const temSinal = talento.habilidades.length > 0 || talento.areas.length > 0;
  const meus = historico.itensPorPessoa.get(talento.id) ?? new Set<string>();
  const outros = new Map([...historico.itensPorPessoa].filter(([id]) => id !== talento.id));
  const lista = pedidos.map((p) => {
    const itens = itensDoPedido(p);
    const componentes: Componentes = {
      conteudo: conteudoDe(p, talento),
      geofencing: geofencing(talento, p),
      urgencia: urgencia(p.prazo, agora),
      custo: custo(p.remuneracao, talento.valorTipico),
      colaborativo: itens.reduce((s, i) => s + colaborativo(meus, outros, i), 0) / itens.length,
    };
    const m: MotivoV1[] = motivos(componentes, talento.habilidades.length > 0);
    // relação fraca (só a área): a tela diz isso, não "combina com as suas habilidades"
    if (componentes.conteudo > 0 && componentes.conteudo < 0.5) m.unshift("AREA_DE_INTERESSE");
    return {
      id: p.id,
      pontuacao: pontuar(componentes, historico.interacoes),
      motivos: temSinal && m.length ? m : (["GERAL", ...m] as MotivoV1[]),
      componentes,
      createdAt: p.createdAt,
    };
  });
  // sem sinal nenhum da pessoa (pulou o questionário e não tem habilidades), valem todos, identificados como gerais;
  // com sinal, só entra o que tem relação com ela (sem completar a lista com recentes, que contaminaria a precisão)
  return ordenar(temSinal ? lista.filter((i) => i.componentes.conteudo > 0 || i.componentes.colaborativo > 0) : lista, limite);
}

// Lado do cliente: quais talentos mostrar para um pedido dele
export function talentosParaPedido(pedido: Pedido, clienteId: string, talentos: Talento[], historico: Historico, agora: Date, limite = 10): Item[] {
  const urgente = urgencia(pedido.prazo, agora) >= 0.7;
  const meus = historico.itensPorPessoa.get(clienteId) ?? new Set<string>();
  const outros = new Map([...historico.itensPorPessoa].filter(([id]) => id !== clienteId));
  const lista = talentos.map((t) => {
    const componentes: Componentes = {
      conteudo: conteudoDe(pedido, t),
      geofencing: geofencing(pedido, t),
      // com prazo curto, quem está com menos trabalho em andamento tem mais chance de atender a tempo
      urgencia: urgente ? 1 / (1 + t.emAndamento) : 0.5,
      custo: custo(pedido.remuneracao, t.valorTipico),
      colaborativo: colaborativo(meus, outros, t.id),
    };
    const m: MotivoV1[] = motivos({ ...componentes, urgencia: 0 }, t.habilidades.length > 0);
    if (urgente && t.emAndamento === 0) m.push("DISPONIVEL_PARA_O_PRAZO");
    return { id: t.id, pontuacao: pontuar(componentes, historico.interacoes), motivos: m, componentes, createdAt: t.createdAt };
  });
  return ordenar(lista.filter((i) => i.componentes.conteudo > 0), limite);
}
