// Indicadores do ImpactScore (PDF, Seção 4), só leitura e sem dado pessoal:
//   média do índice entre talentos com número (meta: acima de 3,5)
//   coeficiente de confiança (meta: correlação acima de 0,7), por validade preditiva: o índice que o talento tinha
//   ANTES de cada avaliação contra a nota dada nela. Correlacionar o índice com a média que o compõe seria circular.
//   A definição final é do orientador.
//
// Uso (no container): docker compose exec backend npm run impactscore:metricas
import "dotenv/config";
import prisma from "../src/configs/prisma.js";
import { calcular, correlacao, VERSAO_IMPACTSCORE } from "../src/modules/impactscore/formula.js";
import { avaliacoesDeTalentos, interacoesConcluidas, mediasGerais } from "../src/modules/impactscore/impactscore.service.js";

try {
  const todas = (await avaliacoesDeTalentos()).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const ids = [...new Set(todas.map((a) => a.talentoId))];
  const interacoes = await interacoesConcluidas(ids);
  const gerais = mediasGerais(todas);

  const atuais = ids
    .map((id) => calcular(todas.filter((a) => a.talentoId === id), interacoes.filter((i) => i.talentoId === id).length, gerais).nota)
    .filter((n): n is number => n !== null);

  const pares: [number, number][] = [];
  for (const a of todas) {
    const antes = todas.filter((x) => x.createdAt < a.createdAt);
    const doTalento = antes.filter((x) => x.talentoId === a.talentoId);
    const feitas = interacoes.filter((i) => i.talentoId === a.talentoId && i.em < a.createdAt).length;
    const nota = calcular(doTalento, feitas, mediasGerais(antes)).nota;
    if (nota !== null) pares.push([nota, (a.tecnica + a.comportamental) / 2]);
  }
  const r = correlacao(pares);

  console.log(`ImpactScore ${VERSAO_IMPACTSCORE}`);
  console.log(`talentos avaliados: ${ids.length}; com número (3 avaliações ou mais): ${atuais.length}`);
  console.log(`média do índice: ${atuais.length ? (atuais.reduce((s, n) => s + n, 0) / atuais.length).toFixed(2) : "sem dados"} (meta: acima de 3,5)`);
  console.log(`confiança (validade preditiva): ${r === null ? "sem dados suficientes" : r.toFixed(2)} em ${pares.length} pares (meta: acima de 0,7)`);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
