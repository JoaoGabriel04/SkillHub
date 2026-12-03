// Confere a fórmula do ImpactScore com casos montados à mão, sem banco. Falha com código 1.
// Uso (no container): docker compose exec backend npm run check:impactscore
import { calcular, correlacao, notaDoVolume } from "../src/modules/impactscore/formula.js";

let falhas = 0;
const confere = (nome: string, cond: boolean) => {
  if (!cond) falhas++;
  console.log(`${cond ? "OK   " : "FALHA"} ${nome}`);
};
const gerais = { tecnica: 3, comportamental: 3 };
const cinco = { tecnica: 5, comportamental: 5 };

confere("volume: 1 sem interações, 5 a partir de 20, crescente", notaDoVolume(0) === 1 && notaDoVolume(20) === 5 && notaDoVolume(100) === 5 && notaDoVolume(3) > notaDoVolume(1));
const novo = calcular([cinco, cinco], 2, gerais);
confere("menos de 3 avaliações: novo talento, sem número", novo.novoTalento && novo.nota === null && novo.avaliacoes === 2);
const tres = calcular([cinco, cinco, cinco], 3, gerais);
confere("suavização: três notas 5 não dão 5 (puxadas para a média geral)", tres.detalhe.tecnica === 4 && tres.nota !== null && tres.nota < 4.5);
const muitos = calcular(Array(30).fill(cinco), 30, gerais);
confere("com muito histórico, aproxima de 5", muitos.nota !== null && muitos.nota > 4.8);
const ruim = calcular(Array(3).fill({ tecnica: 1, comportamental: 1 }), 3, gerais);
confere("fica sempre entre 1 e 5 e distingue bom de ruim", ruim.nota! >= 1 && ruim.nota! < tres.nota!);
confere("correlação: direta 1, inversa -1, sem pares ou sem variação null", correlacao([[1, 1], [2, 2], [3, 3]]) === 1 &&
  correlacao([[1, 3], [2, 2], [3, 1]]) === -1 && correlacao([[1, 1]]) === null && correlacao([[2, 1], [2, 2], [2, 3]]) === null);

console.log(falhas ? `\n${falhas} falha(s).` : "\nTodos os casos passaram.");
process.exit(falhas ? 1 : 0);
