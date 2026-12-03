// Métricas do SkillMatch (Fase 21E), só leitura, por lado, versão e grupo. Não imprime dado pessoal.
// Duas leituras de "relevante", porque a definição depende do orientador:
//   implícita: a pessoa agiu (talento: candidatou-se; cliente: convidou) entre o que foi mostrado
//   explícita: "Foi útil" / ("Foi útil" + "Não é para mim" ou "Dispensar")
// Precision@10: média, por pessoa, da fração relevante (agiu ou marcou útil) entre as 10 primeiras que ela recebeu.
//
// Uso (no container): docker compose exec backend npm run skillmatch:metricas
import "dotenv/config";
import prisma from "../src/configs/prisma.js";

type Linha = { pessoa: string; versao: string; grupo: string; posicao: number; agiu: boolean; util: boolean; recusou: boolean; clicou: boolean; aceita: boolean };

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "sem dados");

function resumir(lado: string, linhas: Linha[]) {
  console.log(`\n== ${lado} ==`);
  if (!linhas.length) return console.log("Nada registrado.");
  for (const chave of [...new Set(linhas.map((l) => `${l.versao}|${l.grupo}`))].sort()) {
    const [versao, grupo] = chave.split("|");
    const g = linhas.filter((l) => l.versao === versao && l.grupo === grupo);
    const conta = (f: (l: Linha) => boolean) => g.filter(f).length;
    const porPessoa = new Map<string, Linha[]>();
    for (const l of g) if (l.posicao <= 10) porPessoa.set(l.pessoa, [...(porPessoa.get(l.pessoa) ?? []), l]);
    const precisoes = [...porPessoa.values()].map((ls) => ls.filter((l) => l.agiu || l.util).length / ls.length);
    const media = precisoes.reduce((s, p) => s + p, 0) / (precisoes.length || 1);
    const util = conta((l) => l.util), recusou = conta((l) => l.recusou);
    console.log(`\nversão ${versao}, grupo ${grupo}: ${g.length} mostradas a ${new Set(g.map((l) => l.pessoa)).size} pessoas`);
    console.log(`  cliques ${conta((l) => l.clicou)} · ações ${conta((l) => l.agiu)} · contratações ${conta((l) => l.aceita)} · "útil" ${util} · recusadas ${recusou}`);
    console.log(`  precisão implícita: ${pct(conta((l) => l.agiu), g.length)}`);
    console.log(`  precisão explícita: ${pct(util, util + recusou)}`);
    console.log(`  Precision@10 média por pessoa: ${precisoes.length ? `${(100 * media).toFixed(1)}%` : "sem dados"}`);
  }
}

try {
  const [talento, cliente, contratados] = await Promise.all([
    prisma.recomendacao.findMany(),
    prisma.sugestaoTalento.findMany(),
    prisma.servico.findMany({
      where: { aceitoEm: { not: null } },
      select: { createdAt: true, aceitoEm: true, recomendacoes: { where: { aceitaEm: { not: null } }, select: { id: true } } },
    }),
  ]);
  resumir(
    "Talento (pedidos recomendados)",
    talento.map((r) => ({
      pessoa: r.userId, versao: r.versao, grupo: r.grupo, posicao: r.posicao,
      agiu: !!r.candidatouEm, util: !!r.utilEm, recusou: !!r.descartadaEm, clicou: !!r.clicadaEm, aceita: !!r.aceitaEm,
    }))
  );
  resumir(
    "Cliente (talentos sugeridos; é o lado do KPI de 80% do projeto)",
    cliente.map((r) => ({
      pessoa: r.clienteId, versao: r.versao, grupo: r.grupo, posicao: r.posicao,
      agiu: !!r.convidadaEm, util: !!r.utilEm, recusou: !!r.dispensadaEm, clicou: !!r.clicadaEm, aceita: !!r.aceitaEm,
    }))
  );
  const horas = (l: typeof contratados) =>
    l.length ? `${(l.reduce((s, x) => s + (x.aceitoEm!.getTime() - x.createdAt.getTime()), 0) / l.length / 3_600_000).toFixed(1)} h (${l.length} pedidos)` : "sem dados";
  console.log("\n== Latência de contratação (meta: abaixo de 48 h) ==");
  console.log(`todos os pedidos aceitos: ${horas(contratados)}`);
  console.log(`aceitos vindos de uma recomendação: ${horas(contratados.filter((c) => c.recomendacoes.length))}`);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
