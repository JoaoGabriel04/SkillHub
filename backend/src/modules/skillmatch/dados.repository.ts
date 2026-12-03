// Leituras do SkillMatch v1: só o que o cálculo usa, convertido para os tipos do ranking.
import type { Prisma } from "@prisma/client";
import prisma from "../../configs/prisma.js";
import { CATEGORIA_DA_AREA } from "../recomendacao/baseline.js";
import { mediana } from "./pontuacao.js";
import { itensDoPedido, type Historico, type Pedido, type Talento } from "./ranking.js";

export const MAXIMO_DE_CANDIDATOS = 200;

const habilidadesDoPedido = {
  select: { habilidadeId: true, obrigatoria: true, nivelMinimo: true, habilidade: { select: { tipo: true } } },
} as const;

export const paraPedidoSelect = {
  id: true,
  categoria: true,
  remuneracao: true,
  prazo: true,
  createdAt: true,
  autor: { select: { cidade: true, bairro: true } },
  habilidades: habilidadesDoPedido,
} satisfies Prisma.ServicoSelect;

export const paraPedido = (s: Prisma.ServicoGetPayload<{ select: typeof paraPedidoSelect }>): Pedido => ({
  id: s.id,
  categoria: s.categoria,
  remuneracao: s.remuneracao,
  prazo: s.prazo,
  createdAt: s.createdAt,
  cidade: s.autor.cidade,
  bairro: s.autor.bairro,
  habilidades: s.habilidades.map((h) => ({
    habilidadeId: h.habilidadeId,
    tipo: h.habilidade.tipo,
    obrigatoria: h.obrigatoria,
    nivelMinimo: h.nivelMinimo,
  })),
});

export const paraTalentoSelect = {
  id: true,
  cidade: true,
  bairro: true,
  createdAt: true,
  preferencia: { select: { areas: true } },
  habilidades: { select: { habilidadeId: true, nivel: true, habilidade: { select: { categoria: true } } } },
  candidaturasEnviadas: { where: { valorProposto: { not: null } }, select: { valorProposto: true } },
  _count: { select: { servicosExecutados: { where: { status: "EM_ANDAMENTO" } } } },
} satisfies Prisma.UserSelect;

export const paraTalento = (u: Prisma.UserGetPayload<{ select: typeof paraTalentoSelect }>): Talento => ({
  id: u.id,
  cidade: u.cidade,
  bairro: u.bairro,
  createdAt: u.createdAt,
  areas: (u.preferencia?.areas ?? []).map((a) => CATEGORIA_DA_AREA[a]).filter(Boolean),
  habilidades: u.habilidades.map((h) => ({ habilidadeId: h.habilidadeId, nivel: h.nivel, categoria: h.habilidade.categoria })),
  valorTipico: mediana(u.candidaturasEnviadas.map((c) => c.valorProposto!)),
  emAndamento: u._count.servicosExecutados,
});

function juntar(historico: Map<string, Set<string>>, pessoa: string, item: string) {
  const itens = historico.get(pessoa) ?? new Set<string>();
  itens.add(item);
  historico.set(pessoa, itens);
}

// ponytail: o histórico é lido inteiro a cada consulta; com volume, passa a ser uma tabela calculada de tempos em tempos
export async function historicoDosTalentos(): Promise<Historico> {
  const linhas = await prisma.candidatura.findMany({
    select: { colaboradorId: true, servico: { select: { categoria: true, habilidades: habilidadesDoPedido } } },
  });
  const itensPorPessoa = new Map<string, Set<string>>();
  for (const { colaboradorId, servico } of linhas) {
    const itens = itensDoPedido({
      categoria: servico.categoria,
      habilidades: servico.habilidades.map((h) => ({ ...h, tipo: h.habilidade.tipo })),
    });
    for (const item of itens) juntar(itensPorPessoa, colaboradorId, item);
  }
  return { interacoes: linhas.length, itensPorPessoa };
}

// do lado do cliente, os itens são os talentos que cada autor já contratou ou convidou
export async function historicoDosClientes(): Promise<Historico> {
  const [contratos, convites] = await Promise.all([
    prisma.candidatura.findMany({ where: { status: "ACEITA" }, select: { colaboradorId: true, servico: { select: { autorId: true } } } }),
    prisma.sugestaoTalento.findMany({ where: { convidadaEm: { not: null } }, select: { clienteId: true, talentoId: true } }),
  ]);
  const itensPorPessoa = new Map<string, Set<string>>();
  for (const c of contratos) juntar(itensPorPessoa, c.servico.autorId, c.colaboradorId);
  for (const c of convites) juntar(itensPorPessoa, c.clienteId, c.talentoId);
  return { interacoes: contratos.length + convites.length, itensPorPessoa };
}
