"use client";

import { useState } from "react";
import useSWR from "swr";
import { isAxiosError } from "axios";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageTitle } from "@/components/app/page-title";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { formatarMeta, formatarValor, getPainel, mesAtualBrasilia, progresso, rotuloDoMes, somarMeses } from "@/lib/indicadores";
import { cn } from "@/lib/utils";
import type { Categoria, Indicador } from "@/types/indicador";

const CATEGORIAS: Categoria[] = ["Adesão", "Engajamento", "Matching", "Impacto social", "Reputação"];

const botaoMes =
  "flex size-9 items-center justify-center rounded-[10px] border border-glass-border bg-card-fill text-foreground-secondary transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40";

function CartaoIndicador({ indicador }: { indicador: Indicador }) {
  const { nome, valor, unidade, meta, sentido, atingida, detalhe } = indicador;
  const parte = progresso(valor, meta);
  // O estado sai em texto, não só na cor da barra
  const estado = atingida === null ? null : atingida ? "Meta atingida" : sentido === "maximo" ? "Acima da meta" : "Abaixo da meta";
  return (
    <ContentCard className="flex flex-col gap-2 p-4 lg:p-5">
      <h3 className="text-[15px] text-foreground-secondary sm:text-[16px]">{nome}</h3>
      <p className={cn("text-[32px] leading-none font-bold tabular-nums sm:text-[36px]", valor === null ? "text-muted-foreground" : "text-foreground")}>
        {formatarValor(valor, unidade)}
      </p>
      {meta !== null && (
        <>
          <div
            role="progressbar"
            aria-label={`${nome}: progresso até a meta`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(parte * 100)}
            className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-2"
          >
            <div className={cn("h-full rounded-full", atingida ? "bg-accent" : "bg-muted-foreground/60")} style={{ width: `${parte * 100}%` }} />
          </div>
          <div className="flex items-center justify-between gap-2 font-secondary text-[13px]">
            <span className="text-muted-foreground">Meta: {formatarMeta(meta, indicador)}</span>
            {estado && <span className={cn("font-medium", atingida ? "text-accent-text" : "text-warning")}>{estado}</span>}
          </div>
        </>
      )}
      <p className="font-secondary text-[13px] leading-snug text-muted-foreground">{detalhe}</p>
    </ContentCard>
  );
}

// Fase 22A: painel mínimo dos indicadores do piloto (proposta PIBITI, Seção 4), só para os e-mails de INDICADORES_EMAILS.
export default function IndicadoresPage() {
  const atual = mesAtualBrasilia();
  const [mes, setMes] = useState(atual);
  const { data, error, isLoading } = useSWR(["indicadores", mes], () => getPainel(mes), { keepPreviousData: true, revalidateOnFocus: false });

  const restrito = isAxiosError(error) && error.response?.status === 403;

  return (
    <main className="pb-4">
      <PageTitle>Indicadores</PageTitle>

      {restrito ? (
        <ContentCard className="mt-8 p-6">
          <h2 className="text-[18px] font-bold text-foreground">Acesso restrito</h2>
          <p className="mt-2 font-secondary text-[15px] text-muted-foreground">
            Este painel é para os pesquisadores do projeto. Se você precisa dele, peça para o seu e-mail entrar na lista de acesso.
          </p>
        </ContentCard>
      ) : (
        <>
          <p className="mt-3 font-secondary text-[15px] text-muted-foreground sm:max-w-xl">
            Números do piloto, calculados direto do banco a cada consulta. As metas são as da proposta PIBITI, Seção 4.
          </p>

          <div className="mt-6 flex items-center gap-3">
            <button type="button" aria-label="Mês anterior" onClick={() => setMes(somarMeses(mes, -1))} className={botaoMes}>
              <ChevronLeft aria-hidden size={20} />
            </button>
            <p aria-live="polite" className="min-w-[10.5rem] text-center text-[17px] font-medium text-foreground first-letter:uppercase">
              {rotuloDoMes(mes)}
            </p>
            <button type="button" aria-label="Próximo mês" disabled={mes >= atual} onClick={() => setMes(somarMeses(mes, 1))} className={botaoMes}>
              <ChevronRight aria-hidden size={20} />
            </button>
          </div>

          {error && !restrito && (
            <p role="alert" className="mt-6 text-danger">
              Não foi possível carregar os indicadores. Tente de novo em instantes.
            </p>
          )}
          {isLoading && !data && <p className="mt-6 font-secondary text-[15px] text-muted-foreground">Carregando indicadores...</p>}

          {data && (
            <div className="mt-8 flex flex-col gap-8">
              {CATEGORIAS.map((categoria) => {
                const itens = data.indicadores.filter((i) => i.categoria === categoria);
                if (!itens.length) return null;
                return (
                  <section key={categoria} aria-label={categoria}>
                    <SectionHeader title={categoria} />
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {itens.map((indicador) => (
                        <CartaoIndicador key={indicador.id} indicador={indicador} />
                      ))}
                    </div>
                  </section>
                );
              })}

              <section aria-label="Ainda sem dado">
                <SectionHeader title="Ainda sem dado" />
                <ContentCard className="mt-3 divide-y divide-foreground/10">
                  {data.pendentes.map((p) => (
                    <div key={p.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6 lg:px-5">
                      <p className="text-[15px] font-medium text-foreground sm:w-72 sm:shrink-0">
                        {p.nome} <span className="font-secondary text-[13px] font-normal text-muted-foreground">(meta: {p.meta})</span>
                      </p>
                      <p className="font-secondary text-[13px] text-muted-foreground">{p.motivo}</p>
                    </div>
                  ))}
                </ContentCard>
              </section>

              <p className="font-secondary text-[12px] text-muted-foreground">
                Atualizado em {new Date(data.geradoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}.
              </p>
            </div>
          )}
        </>
      )}
    </main>
  );
}
