import { podeVerIndicadores } from "../../configs/indicadores.js";
import { AppError } from "../../utils/AppError.js";
import indicadorRepository, { type Periodo } from "./indicador.repository.js";
import type { IndicadoresQuery } from "./indicador.schema.js";

// Painel mínimo de indicadores (Fase 22A). Metas: proposta PIBITI, Seção 4. Tudo é derivado das tabelas que já
// existem; nenhum número é guardado. O mês vai de 00:00 a 00:00 no horário de Brasília (UTC-3).
const DESLOCAMENTO_BRASILIA_H = 3;
const META = { talentos: 100, mpesEClientes: 50, transacoes: 200, retencao: 60, latenciaHoras: 48, renda: 5000 } as const;
const TRANSACOES_PARA_RETER = 3; // "mais de 3 transações"

export type Indicador = {
  id: string;
  categoria: "Adesão" | "Engajamento" | "Reputação" | "Matching" | "Impacto social";
  nome: string;
  valor: number | null; // null: sem dados no período
  unidade: "cadastros" | "transações" | "%" | "horas" | "créditos" | "nota";
  meta: number | null;
  sentido: "minimo" | "maximo" | null; // minimo: bater a meta é chegar nela ou passar; maximo: ficar abaixo dela
  atingida: boolean | null;
  detalhe: string;
  composicao?: { numerador: number; denominador: number };
};

export type Pendente = { id: string; categoria: Indicador["categoria"]; nome: string; meta: string; motivo: string };

export type Painel = {
  mes: string;
  periodo: { inicio: string; fim: string };
  geradoEm: string;
  indicadores: Indicador[];
  pendentes: Pendente[];
};

// Os que o sistema ainda não consegue medir (PDF, Seção 4), com o que falta para cada um
const PENDENTES: Pendente[] = [
  { id: "impactscore-medio", categoria: "Reputação", nome: "Média do ImpactScore", meta: "acima de 3,5", motivo: "O ImpactScore (is-1.0) já é calculado; a média sai por script até a fórmula ser confirmada." },
  { id: "coeficiente-confianca", categoria: "Reputação", nome: "Coeficiente de confiança", meta: "acima de 0,7", motivo: "Falta definir como medir." },
  { id: "precisao-skillmatch", categoria: "Matching", nome: "Precisão do SkillMatch", meta: "80%", motivo: "O SkillMatch registra as sugestões; falta definir o que é recomendação relevante." },
  { id: "itens-portfolio", categoria: "Impacto social", nome: "Itens nos Portfólios de Impacto", meta: "500 por mês", motivo: "Falta definir o que conta como item de portfólio." },
];

const arredondar = (n: number, casas: number) => Math.round(n * 10 ** casas) / 10 ** casas;

// "AAAA-MM" do mês atual, no horário de Brasília
export const mesAtual = (agora = new Date()) => {
  const d = new Date(agora.getTime() - DESLOCAMENTO_BRASILIA_H * 3_600_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export function periodoDoMes(mes: string): Periodo {
  const [ano, m] = mes.split("-").map(Number);
  return {
    inicio: new Date(Date.UTC(ano, m - 1, 1, DESLOCAMENTO_BRASILIA_H)),
    fim: new Date(Date.UTC(ano, m, 1, DESLOCAMENTO_BRASILIA_H)),
  };
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

const indicadorService = {
  async permitido(userId: string) {
    const email = await indicadorRepository.emailDoUsuario(userId);
    return !!email && podeVerIndicadores(email);
  },

  async painel(userId: string, query: IndicadoresQuery): Promise<Painel> {
    if (!(await this.permitido(userId))) throw new AppError("Acesso restrito aos pesquisadores do projeto", 403);

    const mes = query.mes ?? mesAtual();
    const periodo = periodoDoMes(mes);
    const repo = indicadorRepository;

    const [talentos, mpesEClientes, servicos, pedidos, contratacoes, renda, notas, porColaborador, porVendedor] = await Promise.all([
      repo.contarCadastros(["Colaborador"], periodo),
      repo.contarCadastros(["Cliente", "Empresa"], periodo),
      repo.contarServicosConcluidos(periodo),
      repo.contarPedidosConcluidos(periodo),
      repo.contratacoesDoMes(periodo),
      repo.rendaDoMes(periodo),
      repo.notasDoMes(periodo),
      repo.servicosConcluidosPorColaborador(periodo.fim),
      repo.pedidosConcluidosPorVendedor(periodo.fim),
    ]);

    // Retenção: entre os talentos que concluíram alguma transação até o fim do mês, quantos passaram de 3
    const porTalento = new Map<string, number>();
    for (const g of porColaborador) porTalento.set(g.colaboradorId!, (porTalento.get(g.colaboradorId!) ?? 0) + g._count._all);
    for (const g of porVendedor) porTalento.set(g.vendedorId!, (porTalento.get(g.vendedorId!) ?? 0) + g._count._all);
    const ativos = await repo.idsDeTalentos([...porTalento.keys()]);
    const retidos = ativos.filter((id) => porTalento.get(id)! > TRANSACOES_PARA_RETER).length;

    // Latência: média, em horas, entre postar o pedido e aceitar a candidatura (só os aceitos no mês)
    const horas = contratacoes.map((c) => (c.aceitoEm!.getTime() - c.createdAt.getTime()) / 3_600_000);
    const latencia = horas.length ? arredondar(horas.reduce((s, h) => s + h, 0) / horas.length, 1) : null;

    const somaNotas = notas._sum.nota ?? 0;
    const transacoes = servicos + pedidos;

    const indicadores: Indicador[] = [
      {
        id: "cadastro-talentos", categoria: "Adesão", nome: "Cadastro de talentos", valor: talentos, unidade: "cadastros",
        meta: META.talentos, sentido: "minimo", atingida: talentos >= META.talentos,
        detalhe: "Contas novas com perfil Colaborador no mês.",
      },
      {
        id: "cadastro-mpes-clientes", categoria: "Adesão", nome: "Cadastro de MPEs e clientes", valor: mpesEClientes, unidade: "cadastros",
        meta: META.mpesEClientes, sentido: "minimo", atingida: mpesEClientes >= META.mpesEClientes,
        detalhe: "Contas novas com perfil Cliente ou Empresa no mês.",
      },
      {
        id: "volume-transacoes", categoria: "Engajamento", nome: "Volume de transações", valor: transacoes, unidade: "transações",
        meta: META.transacoes, sentido: "minimo", atingida: transacoes >= META.transacoes,
        detalhe: `${plural(servicos, "serviço concluído", "serviços concluídos")} e ${plural(pedidos, "pedido de produto concluído", "pedidos de produto concluídos")} no mês.`,
      },
      {
        id: "retencao-talentos", categoria: "Engajamento", nome: "Retenção de talentos",
        valor: ativos.length ? arredondar((retidos / ativos.length) * 100, 1) : null, unidade: "%",
        meta: META.retencao, sentido: "minimo", atingida: ativos.length ? (retidos / ativos.length) * 100 >= META.retencao : null,
        detalhe: `${retidos} de ${plural(ativos.length, "talento ativo", "talentos ativos")} fizeram mais de ${TRANSACOES_PARA_RETER} transações (acumulado até o fim do mês).`,
        composicao: { numerador: retidos, denominador: ativos.length },
      },
      {
        id: "latencia-contratacao", categoria: "Matching", nome: "Latência de contratação", valor: latencia, unidade: "horas",
        meta: META.latenciaHoras, sentido: "maximo", atingida: latencia === null ? null : latencia < META.latenciaHoras,
        detalhe: horas.length ? `Média de ${plural(horas.length, "contratação", "contratações")} aceitas no mês, da postagem ao aceite.` : "Nenhuma contratação aceita no mês.",
      },
      {
        id: "geracao-renda", categoria: "Impacto social", nome: "Geração de renda", valor: renda._sum.valor ?? 0, unidade: "créditos",
        meta: META.renda, sentido: "minimo", atingida: (renda._sum.valor ?? 0) >= META.renda,
        detalhe: "Recebimentos dos talentos no mês, em créditos. A conversão para reais (1 crédito = R$ 1) ainda depende de validação.",
      },
      {
        id: "nota-media", categoria: "Reputação", nome: "Nota média recebida", valor: notas._count ? arredondar(somaNotas / notas._count, 2) : null, unidade: "nota",
        meta: null, sentido: null, atingida: null,
        detalhe: notas._count
          ? `${plural(notas._count, "avaliação", "avaliações")} no mês, nota única de 1 a 5. Não é o ImpactScore.`
          : "Nenhuma avaliação no mês. Nota única de 1 a 5, não é o ImpactScore.",
      },
    ];

    return {
      mes,
      periodo: { inicio: periodo.inicio.toISOString(), fim: periodo.fim.toISOString() },
      geradoEm: new Date().toISOString(),
      indicadores,
      pendentes: PENDENTES,
    };
  },
};

export default indicadorService;
