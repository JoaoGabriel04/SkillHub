// SkillMatch v1 (Fase 21C). Funções puras: sem banco e sem HTTP, para serem testadas direto.
// Critérios do PDF (Seções 2 e 6): conteúdo (habilidades), geofencing, urgência, custo e filtragem colaborativa.
// Pesos iguais para os quatro primeiros (aprovado em PLANO_SKILLMATCH_CONFORME_PDF.md); o colaborativo começa em zero
// e cresce com o histórico. Mudar peso ou regra exige uma versão nova.

export const VERSAO_V1 = "v1.0";

export type HabilidadeDaPessoa = { habilidadeId: string; nivel: number };
export type HabilidadeDoPedido = { habilidadeId: string; tipo: "TECNICA" | "COMPORTAMENTAL"; obrigatoria: boolean; nivelMinimo: number | null };
export type Local = { cidade: string | null; bairro: string | null };

export type Motivo =
  | "COMBINA_COM_SUAS_HABILIDADES"
  | "AREA_DE_INTERESSE"
  | "MESMO_BAIRRO"
  | "MESMA_CIDADE"
  | "PRAZO_PROXIMO"
  | "VALOR_COMPATIVEL"
  | "PESSOAS_PARECIDAS";

const norm = (s: string | null) => (s ?? "").trim().toLocaleLowerCase("pt-BR");

/**
 * Conteúdo, de 0 a 1. Obrigatória pesa 2 e desejável 1; nível abaixo do mínimo vale a fração dele.
 * Faltando uma habilidade técnica obrigatória, o resultado cai a um quarto: comportamental nunca compensa (catálogo, 9.6).
 * Pedido sem habilidades: meio ponto quando a pessoa declarou a área ou tem habilidade nela.
 */
export function conteudo(pedido: HabilidadeDoPedido[], pessoa: HabilidadeDaPessoa[], temAreaNaCategoria: boolean): number {
  if (!pedido.length) return temAreaNaCategoria ? 0.5 : 0;
  const nivelDe = new Map(pessoa.map((h) => [h.habilidadeId, h.nivel]));
  let total = 0;
  let obtido = 0;
  let faltaObrigatoria = false;
  for (const h of pedido) {
    const peso = h.obrigatoria ? 2 : 1;
    total += peso;
    const nivel = nivelDe.get(h.habilidadeId);
    if (nivel === undefined) {
      if (h.obrigatoria && h.tipo === "TECNICA") faltaObrigatoria = true;
      continue;
    }
    obtido += peso * (h.nivelMinimo ? Math.min(1, nivel / h.nivelMinimo) : 1);
  }
  const cobertura = obtido / total;
  return faltaObrigatoria ? cobertura * 0.25 : cobertura;
}

export function geofencing(a: Local, b: Local): number {
  if (!norm(a.cidade) || norm(a.cidade) !== norm(b.cidade)) return 0;
  return norm(a.bairro) && norm(a.bairro) === norm(b.bairro) ? 1 : 0.6;
}

// Urgência: quanto mais perto o prazo, maior. Sem prazo, valor baixo (não zero: o pedido continua válido).
export function urgencia(prazo: Date | null, agora: Date): number {
  if (!prazo) return 0.2;
  const dias = (prazo.getTime() - agora.getTime()) / 86_400_000;
  if (dias <= 3) return 1;
  if (dias <= 7) return 0.7;
  if (dias <= 30) return 0.4;
  return 0.2;
}

// Custo: o valor do pedido contra o que o talento costuma cobrar. Sem um dos dois, neutro (0,5).
export function custo(remuneracao: number | null, valorTipico: number | null): number {
  if (remuneracao === null || valorTipico === null || valorTipico <= 0) return 0.5;
  return remuneracao >= valorTipico ? 1 : remuneracao / valorTipico;
}

// Peso do colaborativo: 0 sem histórico, até 0,2 a partir de 50 interações registradas na plataforma
export const pesoColaborativo = (interacoes: number) => Math.min(0.2, (interacoes / 50) * 0.2);

export type Componentes = { conteudo: number; geofencing: number; urgencia: number; custo: number; colaborativo: number };

export function pontuar(c: Componentes, interacoes: number): number {
  const wc = pesoColaborativo(interacoes);
  const cada = (1 - wc) / 4;
  const total = cada * (c.conteudo + c.geofencing + c.urgencia + c.custo) + wc * c.colaborativo;
  return Math.round(total * 1000) / 1000;
}

export function motivos(c: Componentes, temHabilidades: boolean): Motivo[] {
  const m: Motivo[] = [];
  if (c.conteudo >= 0.5) m.push(temHabilidades ? "COMBINA_COM_SUAS_HABILIDADES" : "AREA_DE_INTERESSE");
  if (c.geofencing === 1) m.push("MESMO_BAIRRO");
  else if (c.geofencing > 0) m.push("MESMA_CIDADE");
  if (c.urgencia >= 0.7) m.push("PRAZO_PROXIMO");
  if (c.custo === 1) m.push("VALOR_COMPATIVEL");
  if (c.colaborativo > 0) m.push("PESSOAS_PARECIDAS");
  return m;
}

/**
 * Filtragem colaborativa por vizinhança. "vizinhos" são os conjuntos de itens de quem tem ao menos um item em comum com
 * a pessoa; o resultado é a fração dos vizinhos que também escolheram o item avaliado.
 */
export function colaborativo(meus: Set<string>, outros: Map<string, Set<string>>, item: string): number {
  let vizinhos = 0;
  let escolheram = 0;
  for (const itens of outros.values()) {
    if (![...itens].some((i) => i !== item && meus.has(i))) continue;
    vizinhos++;
    if (itens.has(item)) escolheram++;
  }
  return vizinhos ? escolheram / vizinhos : 0;
}

export const mediana = (valores: number[]): number | null => {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
