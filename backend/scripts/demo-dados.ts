// Dados de demonstração para o painel de indicadores (Fase 22A). Só para o banco de desenvolvimento.
//
//   docker compose exec backend npm run demo:dados -- criar     (apaga os dados de demonstração antigos e cria de novo)
//   docker compose exec backend npm run demo:dados -- remover   (apaga os dados de demonstração)
//
// Tudo que é criado usa e-mails @demo.skillhub.local, sem senha (ninguém consegue entrar nessas contas). Os números
// são fictícios e as datas se espalham pelo mês atual e pelo anterior. As movimentações de créditos entram só no
// extrato (TransacaoCredito): nenhum saldo de conta real é tocado.
import "dotenv/config";
import { randomUUID } from "node:crypto";
import prisma from "../src/configs/prisma.js";
import { mesAtual, periodoDoMes } from "../src/modules/indicador/indicador.service.js";

if (process.env.NODE_ENV === "production") {
  console.error("Recusado: dados de demonstração não rodam em produção.");
  process.exit(2);
}

const DOMINIO = "@demo.skillhub.local";
const H = 3_600_000;

// Gerador pseudoaleatório com semente fixa: rodar de novo cria a mesma forma de dados
let semente = 20261202;
const rand = () => {
  semente = (semente * 1664525 + 1013904223) % 4294967296;
  return semente / 4294967296;
};
const entre = (a: number, b: number) => a + rand() * (b - a);
const inteiro = (a: number, b: number) => Math.floor(entre(a, b + 1));
const sorteia = <T>(lista: readonly T[]) => lista[inteiro(0, lista.length - 1)];

const NOMES = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Felipe", "Gabriela", "Heitor", "Isabela", "João", "Karina", "Lucas", "Marina", "Nuno", "Olivia", "Pedro", "Rafaela", "Sofia", "Tiago", "Vitória"];
const SOBRENOMES = ["Silva", "Souza", "Costa", "Lima", "Alves", "Rocha", "Ribeiro", "Pereira", "Santos", "Moura"];
const TITULOS = ["Aula de reforço de matemática", "Logo para uma loja de bairro", "Conserto de notebook", "Cardápio digital", "Instalação de chuveiro", "Site de uma página", "Pintura de muro", "Cartaz para evento", "Planilha de controle de estoque", "Aula de inglês para iniciantes"];
const CATEGORIAS = ["EDUCACAO", "TECNOLOGIA", "DESIGN_ARTE", "REPAROS"] as const;
const COMENTARIOS = ["Entregou no prazo e explicou tudo.", "Muito atencioso e cuidadoso.", "Bom trabalho, recomendo.", "Resolveu rápido.", "Ficou como combinamos.", null, null];
const PRODUTOS = ["Caderno artesanal", "Bolsa de tecido", "Chaveiro de madeira", "Quadro decorativo", "Kit de adesivos", "Livro de receitas"];

const sufixoDoDominio = { endsWith: DOMINIO } as const;

async function remover() {
  const ids = (await prisma.user.findMany({ where: { email: sufixoDoDominio }, select: { id: true } })).map((u) => u.id);
  // pedidos de produto não caem com as contas (as partes são SetNull), então saem antes, pelas partes
  const pedidos = await prisma.pedidoProduto.deleteMany({ where: { OR: [{ compradorId: { in: ids } }, { vendedorId: { in: ids } }] } });
  const usuarios = await prisma.user.deleteMany({ where: { email: sufixoDoDominio } }); // serviços, avaliações e extrato caem em cascata
  console.log(`Removidos: ${usuarios.count} usuários e ${pedidos.count} pedidos de demonstração.`);
}

async function criar() {
  await remover();
  const agora = Date.now();
  const atual = periodoDoMes(mesAtual());
  const anterior = periodoDoMes(mesAtual(new Date(atual.inicio.getTime() - 24 * H)));
  // 55% do que acontece cai no mês atual (até agora) e o resto no anterior
  const instante = () => {
    const atualAgora = rand() < 0.55;
    const [ini, fim] = atualAgora ? [atual.inicio.getTime(), agora] : [anterior.inicio.getTime(), anterior.fim.getTime()];
    return new Date(entre(ini, fim));
  };

  const pessoa = (perfil: "Colaborador" | "Cliente" | "Empresa", n: number) => ({
    id: randomUUID(),
    email: `${perfil.toLowerCase()}.${n}${DOMINIO}`,
    fullName: perfil === "Empresa" ? `Empresa Demo ${n}` : `${sorteia(NOMES)} ${sorteia(SOBRENOMES)} (demo)`,
    perfil,
    profileComplete: true,
    cidade: "Grajaú",
    estado: "MA",
    createdAt: instante(),
  });
  const colaboradores = Array.from({ length: 34 }, (_, i) => pessoa("Colaborador", i + 1));
  const clientes = Array.from({ length: 18 }, (_, i) => pessoa("Cliente", i + 1));
  const empresas = Array.from({ length: 6 }, (_, i) => pessoa("Empresa", i + 1));
  await prisma.user.createMany({ data: [...colaboradores, ...clientes, ...empresas] });

  // Serviços concluídos, de trás para frente: conclusão, aceite e postagem. A escolha do colaborador é enviesada
  // para os primeiros, assim alguns passam de 3 transações (retenção) e a maioria fica abaixo.
  const contratantes = [...clientes, ...empresas];
  const movimentos: { userId: string; valor: number; em: Date; servicoId?: string; pedidoId?: string }[] = [];
  let servicos = 0;
  for (let i = 0; i < 42; i++) {
    const concluidoEm = instante();
    const aceitoEm = new Date(concluidoEm.getTime() - entre(6, 120) * H);
    const createdAt = new Date(aceitoEm.getTime() - entre(1, 70) * H);
    const colaborador = colaboradores[Math.floor(rand() ** 2 * colaboradores.length)];
    const autor = sorteia(contratantes);
    const remuneracao = inteiro(2, 12) * 10;
    const servico = await prisma.servico.create({
      data: {
        titulo: sorteia(TITULOS), descricao: "Pedido fictício de demonstração.", categoria: sorteia(CATEGORIAS), remuneracao,
        status: "CONCLUIDO", autorId: autor.id, colaboradorId: colaborador.id, createdAt, aceitoEm, concluidoEm,
      },
      select: { id: true },
    });
    const notaDoAutor = rand() < 0.7 ? inteiro(4, 5) : inteiro(3, 5);
    await prisma.avaliacao.create({
      data: {
        servicoId: servico.id, avaliadorId: autor.id, avaliadoId: colaborador.id, nota: notaDoAutor, comentario: sorteia(COMENTARIOS),
        createdAt: new Date(Math.min(agora, concluidoEm.getTime() + entre(1, 48) * H)),
      },
    });
    movimentos.push({ userId: colaborador.id, valor: remuneracao, em: concluidoEm, servicoId: servico.id });
    servicos++;
  }

  // Pedidos de produto concluídos: vendedores Colaborador ou Empresa
  const vendedores = [...colaboradores.slice(0, 10), ...empresas];
  let pedidos = 0;
  for (let i = 0; i < 12; i++) {
    const concluidoEm = instante();
    const vendedor = sorteia(vendedores);
    const itens = Array.from({ length: inteiro(1, 2) }, () => ({ nome: sorteia(PRODUTOS), precoUnitario: inteiro(1, 8) * 10, quantidade: inteiro(1, 2), digital: false }));
    const total = itens.reduce((s, it) => s + it.precoUnitario * it.quantidade, 0);
    const pedido = await prisma.pedidoProduto.create({
      data: {
        compradorId: sorteia(clientes).id, vendedorId: vendedor.id, status: "CONCLUIDO", total,
        createdAt: new Date(concluidoEm.getTime() - entre(24, 96) * H), enviadoEm: new Date(concluidoEm.getTime() - entre(6, 24) * H), concluidoEm,
        itens: { create: itens },
      },
      select: { id: true },
    });
    movimentos.push({ userId: vendedor.id, valor: total, em: concluidoEm, pedidoId: pedido.id });
    pedidos++;
  }

  // Extrato: o que cada um recebeu, em ordem de tempo, com o saldo acumulado só dentro do extrato
  movimentos.sort((a, b) => a.em.getTime() - b.em.getTime());
  const acumulado = new Map<string, number>();
  await prisma.transacaoCredito.createMany({
    data: movimentos.map((m) => {
      const saldoApos = (acumulado.get(m.userId) ?? 0) + m.valor;
      acumulado.set(m.userId, saldoApos);
      return { userId: m.userId, tipo: "RECEBIMENTO" as const, valor: m.valor, saldoApos, servicoId: m.servicoId ?? null, pedidoId: m.pedidoId ?? null, createdAt: m.em };
    }),
  });

  console.log(`Criados: ${colaboradores.length} colaboradores, ${clientes.length} clientes, ${empresas.length} empresas, ${servicos} serviços concluídos (com avaliação) e ${pedidos} pedidos de produto.`);
  console.log("Para ver o painel: ponha seu e-mail em INDICADORES_EMAILS no backend/.env e entre em /indicadores.");
}

const comando = process.argv[2];
if (comando !== "criar" && comando !== "remover") {
  console.error("Uso: npm run demo:dados -- criar | remover");
  process.exit(2);
}
await (comando === "criar" ? criar() : remover());
await prisma.$disconnect();
