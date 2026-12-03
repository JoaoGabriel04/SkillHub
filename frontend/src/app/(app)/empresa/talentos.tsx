"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { getApiErrorMessage } from "@/lib/api";
import { chavePipeline, ETAPAS, getTalentos, salvarTalento, type FiltrosTalentos, type PaginaTalentos } from "@/lib/empresa";
import { Cartao } from "./cartao";

const campo = "mt-1 w-full border-b border-field bg-transparent pb-1 text-[14px] text-foreground outline-none focus:border-foreground";
const botao =
  "rounded-full border border-glass-border px-3 py-1 text-[12px] text-foreground-secondary transition-colors hover:text-foreground disabled:opacity-50";
const SEM_FILTROS: FiltrosTalentos = { qualidade: "", cidade: "", notaMinima: "", somenteNovos: false, ordem: "recentes" };

// Os filtros valem ao enviar o formulário. Não há ranking sugerido: a ordem padrão é a de cadastro.
export function Talentos() {
  const { mutate } = useSWRConfig();
  const [rascunho, setRascunho] = useState(SEM_FILTROS);
  const [filtros, setFiltros] = useState(SEM_FILTROS);
  const [erro, setErro] = useState<string | null>(null);
  const paginas = useSWRInfinite(
    (indice, anterior: PaginaTalentos | null) =>
      indice > 0 && !anterior?.nextCursor ? null : (["empresa/talentos", filtros, anterior?.nextCursor ?? null] as const),
    ([, f, cursor]) => getTalentos(f, cursor)
  );
  const talentos = paginas.data?.flatMap((p) => p.talentos);
  const mudar = (parte: Partial<FiltrosTalentos>) => setRascunho((r) => ({ ...r, ...parte }));

  async function salvar(id: string) {
    setErro(null);
    try {
      await salvarTalento(id);
      await Promise.all([paginas.mutate(), mutate(chavePipeline)]);
    } catch (err) {
      setErro(getApiErrorMessage(err, "Não foi possível salvar."));
    }
  }

  return (
    <section aria-label="Talentos" className="mt-8">
      <SectionHeader title="Talentos" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFiltros(rascunho);
        }}
        className="mt-3 grid grid-cols-2 items-end gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <label className="text-[11px] text-muted-foreground">
          Qualidade
          <input value={rascunho.qualidade} onChange={(e) => mudar({ qualidade: e.target.value })} maxLength={40} className={campo} />
        </label>
        <label className="text-[11px] text-muted-foreground">
          Cidade
          <input value={rascunho.cidade} onChange={(e) => mudar({ cidade: e.target.value })} maxLength={60} className={campo} />
        </label>
        <label className="text-[11px] text-muted-foreground">
          Nota mínima
          <select value={rascunho.notaMinima} onChange={(e) => mudar({ notaMinima: e.target.value })} className={campo}>
            {["", "3", "4", "4.5"].map((v) => (
              <option key={v} value={v} className="bg-background">
                {v ? v.replace(".", ",") : "Qualquer"}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-muted-foreground">
          Ordem
          <select value={rascunho.ordem} onChange={(e) => mudar({ ordem: e.target.value as FiltrosTalentos["ordem"] })} className={campo}>
            <option value="recentes" className="bg-background">
              Mais recentes
            </option>
            <option value="media" className="bg-background">
              Maior média
            </option>
          </select>
        </label>
        <label className="flex items-center gap-2 pb-1 text-[12px] text-foreground-secondary">
          <input type="checkbox" checked={rascunho.somenteNovos} onChange={(e) => mudar({ somenteNovos: e.target.checked })} />
          Só novos talentos
        </label>
        <button type="submit" className="rounded-[6px] bg-accent px-4 py-2 text-[13px] font-semibold text-accent-foreground hover:bg-accent-hover">
          Filtrar
        </button>
      </form>

      {erro && (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          {erro}
        </p>
      )}
      {paginas.error && (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          Não foi possível carregar os talentos.
        </p>
      )}
      {!talentos && !paginas.error && <p className="mt-3 text-[13px] text-muted-foreground">Carregando...</p>}
      {talentos?.length === 0 && <p className="mt-3 font-secondary text-[13px] text-muted-foreground">Nenhum talento com esses filtros.</p>}

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {talentos?.map((t) => (
          <li key={t.id} aria-label={t.fullName}>
            <ContentCard className="h-full px-4 py-3">
              <Cartao talento={t}>
                <div className="mt-2 flex justify-end">
                  {t.etapa ? (
                    <span className="text-[12px] text-muted-foreground">No pipeline: {ETAPAS.find((e) => e.valor === t.etapa)!.rotulo}</span>
                  ) : (
                    <button type="button" onClick={() => salvar(t.id)} className={botao}>
                      Salvar
                    </button>
                  )}
                </div>
              </Cartao>
            </ContentCard>
          </li>
        ))}
      </ul>
      {paginas.data?.at(-1)?.nextCursor && (
        <button type="button" onClick={() => paginas.setSize(paginas.size + 1)} className={`${botao} mt-4`}>
          Ver mais
        </button>
      )}
    </section>
  );
}
