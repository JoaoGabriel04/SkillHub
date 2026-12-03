// Teste do painel de indicadores (Fase 22A), chamado pelo e2e. Chama o service direto, sem HTTP, com dados criados
// aqui num mês distante (2030-05), para os números do mês serem exatos. O backend do compose roda sem
// INDICADORES_EMAILS; este processo roda com a lista (com maiúsculas e espaços de propósito):
//
//   docker compose exec -e "INDICADORES_EMAILS= E2E.Indicadores@Example.com ,outro@example.com" backend npx tsx scripts/verificar-indicadores.ts
//
// Imprime na última linha um JSON com os resultados ({ nome, ok, info }[]). Apaga o que criou (e-mails e2e.*).
import "dotenv/config";
import { randomUUID } from "node:crypto";
import prisma from "../src/configs/prisma.js";
import { AppError } from "../src/utils/AppError.js";
import indicadorService, { mesAtual, periodoDoMes } from "../src/modules/indicador/indicador.service.js";
import { indicadoresQuerySchema } from "../src/modules/indicador/indicador.schema.js";

if (!process.env.INDICADORES_EMAILS?.toLowerCase().includes("e2e.indicadores@example.com")) {
  console.error("Rode com INDICADORES_EMAILS contendo e2e.indicadores@example.com.");
  process.exit(2);
}

const resultados: { nome: string; ok: boolean; info?: string }[] = [];
const ok = (nome: string, cond: boolean, info?: unknown) => resultados.push({ nome, ok: cond, info: info === undefined ? undefined : String(info) });
const MES = "2030-05";
const utc = (iso: string) => new Date(iso);
const H = 3_600_000;

const email = (nome: string) => `e2e.ind.${nome}@example.com`;
const usuario = (nome: string, perfil: string, createdAt: string) =>
  ({ id: randomUUID(), email: email(nome), fullName: `Indicadores ${nome} E2E`, perfil, profileComplete: true, createdAt: utc(createdAt) });

async function limpar() {
  const ids = (await prisma.user.findMany({ where: { email: { startsWith: "e2e.ind" } }, select: { id: true } })).map((u) => u.id);
  await prisma.pedidoProduto.deleteMany({ where: { OR: [{ compradorId: { in: ids } }, { vendedorId: { in: ids } }] } });
  await prisma.user.deleteMany({ where: { email: { startsWith: "e2e.ind" } } }); // serviços, avaliações e extrato caem em cascata
}

const painel = async (userId: string, mes?: string) => indicadorService.painel(userId, { mes });
const porId = (p: Awaited<ReturnType<typeof painel>>, id: string) => p.indicadores.find((i) => i.id === id)!;

try {
  await limpar();
  const consulta = usuario("consulta", "Cliente", "2029-01-01T12:00:00Z");
  consulta.email = "e2e.indicadores@example.com"; // a lista aceita maiúsculas e espaços; o e-mail do banco é minúsculo
  const comum = usuario("comum", "Cliente", "2029-01-01T12:00:00Z");
  await prisma.user.createMany({ data: [consulta, comum] });

  // antes: o que já existe no banco (retenção é acumulada até o fim do mês, então entra tudo que há de antes)
  const antes = porId(await painel(consulta.id, MES), "retencao-talentos").composicao!;

  const A = usuario("colaba", "Colaborador", "2030-05-10T12:00:00Z");
  const B = usuario("colabb", "Colaborador", "2030-05-10T12:00:00Z");
  const C = usuario("colabc", "Colaborador", "2030-05-10T12:00:00Z");
  const D = usuario("colabd", "Colaborador", "2030-05-10T12:00:00Z");
  const E = usuario("colabe", "Colaborador", "2030-05-01T02:30:00Z"); // 30/04 23:30 em Brasília: é de abril
  const F = usuario("colabf", "Colaborador", "2030-06-01T02:30:00Z"); // 31/05 23:30 em Brasília: é de maio
  const cliente = usuario("cliente", "Cliente", "2030-05-12T12:00:00Z");
  const empresa = usuario("empresa", "Empresa", "2030-05-12T12:00:00Z");
  await prisma.user.createMany({ data: [A, B, C, D, E, F, cliente, empresa] });

  // um serviço concluído: postagem, aceite (horas depois) e conclusão
  const servico = (colab: { id: string }, postado: string, horasAteAceite: number, concluido: string) =>
    prisma.servico.create({
      data: {
        titulo: "Pedido do teste de indicadores", descricao: "Pedido do e2e.", categoria: "TECNOLOGIA", remuneracao: 50, status: "CONCLUIDO",
        autorId: cliente.id, colaboradorId: colab.id, createdAt: utc(postado), aceitoEm: new Date(utc(postado).getTime() + horasAteAceite * H), concluidoEm: utc(concluido),
      },
      select: { id: true },
    });
  const a1 = await servico(A, "2030-05-02T12:00:00Z", 10, "2030-05-10T12:00:00Z");
  const a2 = await servico(A, "2030-05-02T12:00:00Z", 20, "2030-05-10T12:00:00Z");
  await servico(A, "2030-05-02T12:00:00Z", 10, "2030-05-10T12:00:00Z");
  await servico(A, "2030-05-02T12:00:00Z", 20, "2030-05-10T12:00:00Z");
  await servico(B, "2030-05-02T12:00:00Z", 15, "2030-05-10T12:00:00Z");
  for (let i = 0; i < 3; i++) await servico(C, "2030-05-02T12:00:00Z", 15, "2030-05-10T12:00:00Z");
  for (let i = 0; i < 2; i++) await servico(D, "2030-05-02T12:00:00Z", 15, "2030-05-10T12:00:00Z");
  await servico(E, "2030-04-20T12:00:00Z", 24, "2030-05-01T02:30:00Z"); // concluído em abril (Brasília)
  await servico(F, "2030-05-30T00:00:00Z", 15, "2030-06-01T02:30:00Z"); // concluído em maio (Brasília)
  await servico(F, "2030-05-30T00:00:00Z", 51.2, "2030-06-01T03:30:00Z"); // aceito às 03:12Z e concluído às 03:30Z de 01/06: junho

  // dois pedidos de produto concluídos do colaborador D (com os 2 serviços, passam de 3 transações)
  for (const total of [40, 60]) {
    await prisma.pedidoProduto.create({
      data: { compradorId: cliente.id, vendedorId: D.id, status: "CONCLUIDO", total, createdAt: utc("2030-05-12T12:00:00Z"), concluidoEm: utc("2030-05-15T12:00:00Z"),
        itens: { create: [{ nome: "Item do teste", precoUnitario: total, quantidade: 1 }] } },
    });
  }

  // renda: 4 x 50 do A + 40 + 60 do D = 300 em maio; fora: um recebimento de junho (Brasília) e um bônus de maio
  const recebimento = (userId: string, valor: number, em: string) => ({ userId, tipo: "RECEBIMENTO" as const, valor, saldoApos: valor, createdAt: utc(em) });
  await prisma.transacaoCredito.createMany({
    data: [
      ...Array.from({ length: 4 }, () => recebimento(A.id, 50, "2030-05-10T12:00:00Z")),
      recebimento(D.id, 40, "2030-05-15T12:00:00Z"), recebimento(D.id, 60, "2030-05-15T12:00:00Z"),
      recebimento(D.id, 999, "2030-06-01T03:30:00Z"),
      { userId: A.id, tipo: "BONUS" as const, valor: 500, saldoApos: 500, createdAt: utc("2030-05-03T12:00:00Z") },
    ],
  });

  // notas de maio: 5 e 3 (média 4); a de 01/06 03:30Z já é de junho e fica de fora
  await prisma.avaliacao.createMany({
    data: [
      { servicoId: a1.id, avaliadorId: cliente.id, avaliadoId: A.id, nota: 5, createdAt: utc("2030-05-11T12:00:00Z") },
      { servicoId: a2.id, avaliadorId: cliente.id, avaliadoId: A.id, nota: 3, createdAt: utc("2030-05-11T12:00:00Z") },
      { servicoId: null, avaliadorId: cliente.id, avaliadoId: B.id, nota: 1, createdAt: utc("2030-06-01T03:30:00Z") },
    ],
  });

  // --- acesso ---
  ok("indicadores: a lista de e-mails aceita maiúsculas e espaços", (await indicadorService.permitido(consulta.id)) === true);
  ok("indicadores: quem não está na lista não tem acesso", (await indicadorService.permitido(comum.id)) === false);
  const negado = await painel(comum.id, MES).then(() => null, (e) => e);
  ok("indicadores: sem acesso o painel dá 403", negado instanceof AppError && negado.statusCode === 403, negado?.message);

  // --- entrada ---
  ok("indicadores: mês inválido é recusado", !indicadoresQuerySchema.safeParse({ mes: "2030-13" }).success && !indicadoresQuerySchema.safeParse({ mes: "2030-5" }).success);
  ok("indicadores: mês válido e ausente passam", indicadoresQuerySchema.safeParse({ mes: "2030-05" }).success && indicadoresQuerySchema.safeParse({}).success);
  ok("indicadores: o mês vai de 00:00 a 00:00 em Brasília (03:00 UTC)",
    periodoDoMes(MES).inicio.toISOString() === "2030-05-01T03:00:00.000Z" && periodoDoMes(MES).fim.toISOString() === "2030-06-01T03:00:00.000Z");
  ok("indicadores: sem mês vale o atual", (await painel(consulta.id)).mes === mesAtual());

  // --- números de maio de 2030 ---
  const p = await painel(consulta.id, MES);
  const v = (id: string) => porId(p, id);
  ok("indicadores: 7 indicadores e 4 pendentes", p.indicadores.length === 7 && p.pendentes.length === 4, `${p.indicadores.length}/${p.pendentes.length}`);
  ok("indicadores: cadastro de talentos conta o fim de maio em Brasília e deixa de fora o fim de abril", v("cadastro-talentos").valor === 5, v("cadastro-talentos").valor);
  ok("indicadores: cadastro de MPEs e clientes junta Cliente e Empresa", v("cadastro-mpes-clientes").valor === 2, v("cadastro-mpes-clientes").valor);
  ok("indicadores: volume soma serviços e pedidos concluídos no mês (11 + 2, fora o de abril e o de junho)", v("volume-transacoes").valor === 13, v("volume-transacoes").valor);
  ok("indicadores: latência é a média da postagem ao aceite, só dos aceitos no mês", v("latencia-contratacao").valor === 15 && v("latencia-contratacao").atingida === true, v("latencia-contratacao").valor);
  ok("indicadores: renda soma só os recebimentos do mês (não o bônus nem o de junho)", v("geracao-renda").valor === 300, v("geracao-renda").valor);
  ok("indicadores: nota média do mês (5 e 3) e quantas avaliações", v("nota-media").valor === 4 && v("nota-media").detalhe.includes("2 avaliações"), `${v("nota-media").valor} ${v("nota-media").detalhe}`);
  const depois = v("retencao-talentos").composicao!;
  ok("indicadores: retenção acumulada, 6 talentos ativos novos e 2 com mais de 3 transações (4 serviços; 2 serviços e 2 pedidos; 3 não passa)",
    depois.denominador - antes.denominador === 6 && depois.numerador - antes.numerador === 2, `+${depois.denominador - antes.denominador} ativos, +${depois.numerador - antes.numerador} retidos`);
  ok("indicadores: meta não batida aparece como não atingida", v("cadastro-talentos").atingida === false && v("volume-transacoes").atingida === false);
  ok("indicadores: nota média não tem meta (ainda não é o ImpactScore)", v("nota-media").meta === null && v("nota-media").atingida === null);

  // --- mês vazio ---
  const vazio = await painel(consulta.id, "2030-07");
  const vz = (id: string) => porId(vazio, id);
  ok("indicadores: mês sem dados mostra zero ou nenhum, sem erro", vz("cadastro-talentos").valor === 0 && vz("geracao-renda").valor === 0 &&
    vz("latencia-contratacao").valor === null && vz("latencia-contratacao").atingida === null && vz("nota-media").valor === null);
} finally {
  await limpar();
  await prisma.$disconnect();
}

console.log(JSON.stringify(resultados));
