// Confere o cálculo do SkillMatch v1 com casos montados à mão, sem banco: ordenação, filtros, os dois lados,
// colaborativo e grupo estável. Falha com código 1.
//
// Uso (no container): docker compose exec backend npm run check:skillmatch
import { grupoSorteado } from "../src/modules/skillmatch/grupo.js";
import { colaborativo, conteudo, custo, geofencing, pesoColaborativo, pontuar, urgencia } from "../src/modules/skillmatch/pontuacao.js";
import { pedidosParaTalento, talentosParaPedido, type Historico, type Pedido, type Talento } from "../src/modules/skillmatch/ranking.js";

let falhas = 0;
const confere = (nome: string, cond: boolean) => {
  if (!cond) falhas++;
  console.log(`${cond ? "OK   " : "FALHA"} ${nome}`);
};

const agora = new Date("2026-12-03T12:00:00Z");
const dias = (n: number) => new Date(agora.getTime() + n * 86_400_000);
const vazio: Historico = { interacoes: 0, itensPorPessoa: new Map() };
const js = { habilidadeId: "js", tipo: "TECNICA" as const, obrigatoria: true, nivelMinimo: 3 };
const pedido = (id: string, extra: Partial<Pedido> = {}): Pedido => ({
  id, categoria: "TECNOLOGIA", habilidades: [js], remuneracao: 100, prazo: null, createdAt: agora, cidade: "Grajaú", bairro: "Centro", ...extra,
});
const talento = (id: string, extra: Partial<Talento> = {}): Talento => ({
  id, habilidades: [{ habilidadeId: "js", nivel: 3, categoria: "TECNOLOGIA" }], areas: [], valorTipico: null, emAndamento: 0,
  createdAt: agora, cidade: "Grajaú", bairro: "Centro", ...extra,
});

confere("conteúdo: habilidade no nível pedido vale 1", conteudo([js], [{ habilidadeId: "js", nivel: 4 }], true) === 1);
confere("conteúdo: nível abaixo do mínimo vale a fração", Math.abs(conteudo([js], [{ habilidadeId: "js", nivel: 1 }], true) - 1 / 3) < 1e-9);
confere("conteúdo: comportamental não compensa técnica obrigatória", conteudo(
  [js, { habilidadeId: "com", tipo: "COMPORTAMENTAL", obrigatoria: false, nivelMinimo: null }], [{ habilidadeId: "com", nivel: 4 }], true) < 0.1);
confere("geofencing: bairro 1, cidade 0,6, fora 0", geofencing(pedido("a"), talento("t")) === 1 &&
  geofencing(pedido("a"), talento("t", { bairro: "Outro" })) === 0.6 && geofencing(pedido("a"), talento("t", { cidade: "Imperatriz" })) === 0);
confere("urgência: quanto mais perto, maior", urgencia(dias(2), agora) > urgencia(dias(6), agora) && urgencia(dias(6), agora) > urgencia(dias(20), agora) &&
  urgencia(dias(20), agora) > urgencia(null, agora));
confere("custo: cobre o usual 1, metade 0,5, sem histórico neutro", custo(100, 80) === 1 && custo(50, 100) === 0.5 && custo(null, 100) === 0.5);
confere("colaborativo: peso zero sem histórico e no máximo 0,2", pesoColaborativo(0) === 0 && pesoColaborativo(25) === 0.1 && pesoColaborativo(500) === 0.2);
confere("pontuação sem histórico é a média dos quatro critérios", pontuar({ conteudo: 1, geofencing: 1, urgencia: 0, custo: 0, colaborativo: 1 }, 0) === 0.5);
confere("colaborativo: fração dos vizinhos que escolheram o item",
  colaborativo(new Set(["a"]), new Map([["u1", new Set(["a", "b"])], ["u2", new Set(["a"])], ["u3", new Set(["b"])]]), "b") === 0.5);

const lista = pedidosParaTalento(talento("t"), [
  pedido("longe", { cidade: "Imperatriz" }),
  pedido("perto"),
  pedido("urgente", { prazo: dias(1) }),
  pedido("outra-area", { categoria: "REPAROS", habilidades: [] }),
], vazio, agora);
confere("talento: urgente antes de perto, perto antes de longe; sem relação fica de fora", lista.map((i) => i.id).join() === "urgente,perto,longe");
confere("talento: o motivo explica", lista[0].motivos.includes("PRAZO_PROXIMO") && lista[0].motivos.includes("COMBINA_COM_SUAS_HABILIDADES") && lista[0].motivos.includes("MESMO_BAIRRO"));
const semSinal = pedidosParaTalento(talento("t", { habilidades: [] }), [pedido("x", { categoria: "REPAROS" })], vazio, agora);
confere("talento sem habilidades nem área: recebe, identificado como geral", semSinal.length === 1 && semSinal[0].motivos[0] === "GERAL");

const paraPedido = talentosParaPedido(pedido("p", { prazo: dias(2) }), "cliente", [
  talento("caro", { valorTipico: 400 }),
  talento("ocupado", { emAndamento: 3 }),
  talento("ideal", { valorTipico: 90 }),
  talento("sem-nada", { habilidades: [], areas: [] }),
], vazio, agora);
confere("cliente: quem cabe no valor e está livre vem primeiro; sem relação fica de fora",
  paraPedido[0].id === "ideal" && paraPedido.length === 3 && paraPedido[0].motivos.includes("DISPONIVEL_PARA_O_PRAZO"));
const comHistorico: Historico = { interacoes: 50, itensPorPessoa: new Map([["cliente", new Set(["z"])], ["outro", new Set(["z", "b"])]]) };
const colab = talentosParaPedido(pedido("p"), "cliente", [talento("a"), talento("b")], comHistorico, agora);
confere("cliente: com histórico, o contratado por clientes parecidos sobe", colab[0].id === "b" && colab[0].motivos.includes("PESSOAS_PARECIDAS"));

confere("grupo A/B: estável e usa os dois", grupoSorteado("abc") === grupoSorteado("abc") &&
  new Set(Array.from({ length: 50 }, (_, i) => grupoSorteado(`u${i}`))).size === 2);

console.log(falhas ? `\n${falhas} falha(s).` : "\nTodos os casos passaram.");
process.exit(falhas ? 1 : 0);
