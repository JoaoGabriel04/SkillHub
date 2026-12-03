"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { ChipRow } from "@/components/app/chip-row";
import { FilterChip } from "@/components/app/filter-chip";
import { PageTitle } from "@/components/app/page-title";
import { PublicarServicoDialog } from "@/components/app/publicar-servico-dialog";
import { SectionHeader } from "@/components/app/section-header";
import { ServicoCard } from "@/components/app/servico-card";
import { ServicoCardEsqueleto } from "@/components/app/servico-card-esqueleto";
import { ServicoDetalheDialog } from "@/components/app/servico-detalhe-dialog";
import { ContentCard } from "@/components/ui/content-card";
import { CtaButton } from "@/components/ui/cta-button";
import { useRecomendacoes } from "@/lib/criterios";
import { CHAVE_MEUS_SERVICOS, chaveServicos, getMeusServicos, getServicos, type FiltrosServicos } from "@/lib/servicos";
import { CHAVE_MINHAS_CANDIDATURAS, getMinhasCandidaturas } from "@/lib/candidaturas";
import { useAuthStore } from "@/stores/auth-store";
import { useBusca } from "@/stores/busca-store";
import { CATEGORIAS_SERVICO, type CategoriaServico, type Servico } from "@/types/servico";

// "Mais próximos" volta quando existir distância (Fase 17A: distanciaKm é null)
const ORGANIZAR = ["Mais recentes", "Maior remuneração"] as const;
const REMUNERACAO = ["Até 100 créditos", "De 100 a 300 créditos", "Acima de 300 créditos", "A combinar"] as const;
const PRAZO = ["Até 3 dias", "Até 7 dias", "Até 30 dias", "Sem prazo"] as const;
const LIMITE = 50; // o máximo por requisição da API; "carregar mais" fica para quando o volume justificar

type Organizar = (typeof ORGANIZAR)[number];
type Remuneracao = (typeof REMUNERACAO)[number];
type Prazo = (typeof PRAZO)[number];

const ORDENACAO: Record<Organizar, (a: Servico, b: Servico) => number> = {
  "Mais recentes": (a, b) => b.createdAt.localeCompare(a.createdAt),
  "Maior remuneração": (a, b) => (b.remuneracao ?? -1) - (a.remuneracao ?? -1),
};

function atendeRemuneracao(s: Servico, filtro: Remuneracao) {
  const r = s.remuneracao;
  if (filtro === "A combinar") return r === null;
  if (r === null) return false;
  if (filtro === "Até 100 créditos") return r <= 100;
  if (filtro === "De 100 a 300 créditos") return r > 100 && r <= 300;
  return r > 300;
}

function atendePrazo(s: Servico, filtro: Prazo) {
  if (filtro === "Sem prazo") return s.prazo === null;
  if (s.prazo === null) return false;
  const dias = (new Date(s.prazo).getTime() - Date.now()) / 86_400_000;
  return dias <= { "Até 3 dias": 3, "Até 7 dias": 7, "Até 30 dias": 30 }[filtro];
}

// Busca só depois que a pessoa para de digitar, para não pedir à API a cada tecla
function useDebounce<T>(valor: T, ms = 300) {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return atrasado;
}

// Há espaço para o detalhe ao lado da lista? Abaixo disso ele abre em modal.
const LARGO = "(min-width: 1180px)";
function useLargo() {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia(LARGO);
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    () => window.matchMedia(LARGO).matches,
    () => false
  );
}

const buscarServicos = ([, filtros]: ReturnType<typeof chaveServicos>) => getServicos(filtros);

// designs "Trilho": capa, filtros e "Publicar"; lista em linhas com o detalhe ao lado. Sem filtro: "Seus pedidos"
// (sempre visível; vazio, convida a publicar), "Suas candidaturas", "na sua área" (mesma cidade) e os abertos.
// Fase 17A: dados da API (GET /servicos). Categoria, busca e cidade vão na requisição; remuneração,
// prazo e ordem filtram no cliente o que veio (a API da 17A não tem esses filtros).
export default function ServicosPage() {
  const cidade = useAuthStore((s) => s.user?.cidade ?? null);
  const ehColaborador = useAuthStore((s) => s.user?.perfil === "Colaborador");
  const [busca, setBusca] = useBusca("/servicos");
  const [organizar, setOrganizar] = useState<Organizar | null>(null);
  const [categoria, setCategoria] = useState<CategoriaServico | null>(null);
  const [remuneracao, setRemuneracao] = useState<Remuneracao | null>(null);
  const [prazo, setPrazo] = useState<Prazo | null>(null);
  const [soNaArea, setSoNaArea] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [editando, setEditando] = useState<Servico | null>(null);
  const largo = useLargo();
  const termo = useDebounce(busca.trim());

  const filtrando = Boolean(busca.trim() || categoria || remuneracao || prazo || soNaArea);
  const filtros: FiltrosServicos = {
    limit: LIMITE,
    ...(categoria && { categoria }),
    ...(termo && { q: termo }),
    ...(soNaArea && cidade && { cidade }),
  };
  const lista = useSWR(chaveServicos(filtros), buscarServicos);
  // "Serviços na sua área": pedidos de quem mora na mesma cidade (sem distância ainda)
  const naArea = useSWR(!filtrando && cidade ? chaveServicos({ limit: LIMITE, cidade }) : null, buscarServicos);
  const meus = useSWR(CHAVE_MEUS_SERVICOS, getMeusServicos);
  // Fase 17B: só colaboradores se candidatam, então só eles têm "Suas candidaturas"
  const minhas = useSWR(ehColaborador ? CHAVE_MINHAS_CANDIDATURAS : null, getMinhasCandidaturas);
  const recomendacoes = useRecomendacoes();
  const motivosDe = new Map(recomendacoes.data?.recomendacoes.map((r) => [r.servico.id, r.motivos]));

  const ordem = ORDENACAO[organizar ?? "Mais recentes"];
  const resultados = useMemo(
    () =>
      (lista.data ?? [])
        .filter((s) => (!remuneracao || atendeRemuneracao(s, remuneracao)) && (!prazo || atendePrazo(s, prazo)))
        .sort(ordem),
    [lista.data, remuneracao, prazo, ordem]
  );

  function limparFiltros() {
    setBusca("");
    setCategoria(null);
    setRemuneracao(null);
    setPrazo(null);
    setSoNaArea(false);
  }

  type Grupo = { titulo: string; itens: Servico[]; abrir?: () => void; etiquetas?: Record<string, string> };
  const grupos: Grupo[] = filtrando
    ? [{ titulo: soNaArea ? "Serviços na sua área" : "Resultados", itens: resultados }]
    : [
        ...(meus.data?.length ? [{ titulo: "Seus pedidos", itens: [...meus.data].sort(ordem) }] : []),
        // a linha mostra o status da candidatura; a aceita, num pedido concluído, mostra
        // "Não avaliado" até o colaborador avaliar e "Concluído" depois (Fase 17D)
        ...(minhas.data?.length
          ? [
              {
                titulo: "Suas candidaturas",
                itens: minhas.data.map((c) => c.servico),
                etiquetas: Object.fromEntries(
                  minhas.data.map((c) => [
                    c.servico.id,
                    c.status === "Aceita" && c.servico.status === "Concluído"
                      ? c.servico.avaliacaoPendente
                        ? "Não avaliado"
                        : "Concluído"
                      : `Candidatura ${c.status.toLowerCase()}`,
                  ])
                ),
              },
            ]
          : []),
        { titulo: "Serviços na sua área", itens: [...(naArea.data ?? [])].sort(ordem).slice(0, 4), abrir: () => setSoNaArea(true) },
        { titulo: "Pedidos abertos", itens: resultados },
      ].filter((g) => g.itens.length > 0);

  // o painel mostra o escolhido ou, sem escolha, o primeiro da tela
  const naTela = grupos.flatMap((g) => g.itens);
  const detalhe = naTela.find((s) => s.id === escolhido) ?? naTela[0];

  return (
    <main className="pb-4">
      <PageTitle sub="Pedidos abertos na plataforma. Escolha um para ver o detalhe.">Serviços</PageTitle>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ChipRow label="Filtros" className="gap-2 pb-1">
          <FilterChip label="Organizar" options={ORGANIZAR} value={organizar} onChange={setOrganizar} />
          <FilterChip label="Categoria" options={CATEGORIAS_SERVICO} value={categoria} onChange={setCategoria} />
          <FilterChip label="Remuneração" options={REMUNERACAO} value={remuneracao} onChange={setRemuneracao} />
          <FilterChip label="Prazo" options={PRAZO} value={prazo} onChange={setPrazo} />
        </ChipRow>
        <CtaButton onClick={() => setPublicando(true)}>
          <FontAwesomeIcon icon={faPlus} className="text-[12px]" />
          Publicar
        </CtaButton>
      </div>

      {lista.error ? (
        <div role="alert" className="mt-12 flex flex-col items-center gap-3 text-center">
          <p className="text-[17px] text-muted-foreground">Não foi possível carregar os pedidos.</p>
          <CtaButton onClick={() => lista.mutate()}>Tentar de novo</CtaButton>
        </div>
      ) : !lista.data ? (
        <div aria-busy className="mt-5 flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <ServicoCardEsqueleto key={i} />
          ))}
        </div>
      ) : (
        <div className="mt-5 grid items-start gap-5 min-[1180px]:grid-cols-[minmax(0,1fr)_370px]">
          <div className="min-w-0">
            {/* "Seus pedidos" sem pedidos: o lugar fica visível, com o convite para publicar o primeiro */}
            {!filtrando && meus.data?.length === 0 && (
              <section aria-label="Seus pedidos" className="mb-7">
                <SectionHeader title="Seus pedidos" />
                <ContentCard className="mt-3 flex flex-col items-start gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[17px] text-foreground-secondary">
                    Você ainda não publicou nenhum pedido. Precisa de alguém para um serviço? Publique e ele aparece aqui.
                  </p>
                  <CtaButton onClick={() => setPublicando(true)} className="shrink-0">
                    <FontAwesomeIcon icon={faPlus} className="text-[12px]" />
                    Publicar pedido
                  </CtaButton>
                </ContentCard>
              </section>
            )}
            {grupos.map((g) => (
              <section key={g.titulo} aria-label={g.titulo} className="mb-7">
                <SectionHeader
                  title={g.titulo}
                  onMore={g.abrir}
                  acao={
                    filtrando && (
                      <>
                        <span className="text-[17px] text-muted-foreground">({g.itens.length})</span>
                        <button type="button" onClick={limparFiltros} className="text-[17px] text-accent-text hover:text-foreground">
                          Limpar filtros
                        </button>
                      </>
                    )
                  }
                />
                {g.itens.length === 0 ? (
                  <p className="mt-8 text-center text-[17px] text-muted-foreground">Nenhum pedido encontrado.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2">
                    {g.itens.map((s) => (
                      <li key={s.id}>
                        <ServicoCard
                          servico={s}
                          etiqueta={g.etiquetas?.[s.id]}
                          motivos={motivosDe.get(s.id)}
                          selecionado={largo && detalhe?.id === s.id}
                          onSelecionar={largo ? () => setEscolhido(s.id) : undefined}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {!filtrando && grupos.length === 0 && <p className="mt-8 text-center text-[17px] text-muted-foreground">Nenhum pedido encontrado.</p>}
          </div>
          {largo && detalhe && (
            <aside aria-label="Detalhe do pedido" className="sticky top-[76px]">
              {/* a chave zera o formulário de candidatura ao trocar de pedido */}
              <ServicoDetalheDialog key={detalhe.id} emPainel servico={detalhe} open onOpenChange={() => {}} onEditar={() => setEditando(detalhe)} />
            </aside>
          )}
        </div>
      )}

      {/* montado só enquanto aberto: o formulário sempre começa vazio */}
      {publicando && <PublicarServicoDialog open onOpenChange={setPublicando} />}
      {editando && <PublicarServicoDialog servico={editando} open onOpenChange={(o) => !o && setEditando(null)} />}
    </main>
  );
}
