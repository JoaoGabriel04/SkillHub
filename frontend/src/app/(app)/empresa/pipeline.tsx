"use client";

import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { getApiErrorMessage } from "@/lib/api";
import { chavePipeline, ETAPAS, getPipeline, mudarTalento, removerTalento, type ItemPipeline } from "@/lib/empresa";
import { cn } from "@/lib/utils";
import { Cartao } from "./cartao";

const botao =
  "rounded-full border border-glass-border px-3 py-1 text-[12px] text-foreground-secondary transition-colors hover:text-foreground disabled:opacity-50";

function Item({ item }: { item: ItemPipeline }) {
  const { mutate } = useSWRConfig();
  const [nota, setNota] = useState(item.nota ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { pedidos, avaliacoes } = item.historico;

  async function agir(acao: () => Promise<unknown>) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      await mutate(chavePipeline);
    } catch (err) {
      setErro(getApiErrorMessage(err, "Não foi possível salvar."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <li aria-label={item.talento.fullName}>
      <ContentCard className="px-4 py-3">
        <Cartao talento={item.talento}>
          <p className="font-secondary text-[12px] text-muted-foreground">
            {pedidos === 1 ? "1 pedido seu com essa pessoa" : `${pedidos} pedidos seus com essa pessoa`}
          </p>
          {avaliacoes.map((a) => (
            <p key={a.id} className="font-secondary text-[12px] break-words text-muted-foreground">
              {a.de === "EMPRESA" ? "Você avaliou" : "Avaliou você"}: {a.nota} de 5{a.comentario ? `. ${a.comentario}` : ""}
            </p>
          ))}
          <div role="group" aria-label="Etapa" className="mt-3 flex flex-wrap gap-2">
            {ETAPAS.map((e) => (
              <button
                key={e.valor}
                type="button"
                aria-pressed={item.etapa === e.valor}
                disabled={ocupado}
                onClick={() => item.etapa !== e.valor && agir(() => mudarTalento(item.talento.id, { etapa: e.valor }))}
                className={cn(botao, item.etapa === e.valor && "border-accent bg-accent-soft text-accent-text")}
              >
                {e.rotulo}
              </button>
            ))}
          </div>
          <label className="mt-3 block">
            <span className="text-[11px] text-muted-foreground">Nota privada</span>
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={2}
              maxLength={300}
              className="mt-1 w-full resize-none border-b border-field bg-transparent text-[13px] text-foreground outline-none focus:border-foreground"
            />
          </label>
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" disabled={ocupado} onClick={() => agir(() => removerTalento(item.talento.id))} className={botao}>
              Remover
            </button>
            <button
              type="button"
              disabled={ocupado || nota === (item.nota ?? "")}
              onClick={() => agir(() => mudarTalento(item.talento.id, { nota }))}
              className={botao}
            >
              Salvar nota
            </button>
          </div>
          {erro && (
            <p role="alert" className="mt-2 text-[12px] text-danger">
              {erro}
            </p>
          )}
        </Cartao>
      </ContentCard>
    </li>
  );
}

export function Pipeline() {
  const { data, error } = useSWR(chavePipeline, getPipeline);

  return (
    <section aria-label="Pipeline de talentos" className="mt-8">
      <SectionHeader title="Pipeline de talentos" />
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          Não foi possível carregar o pipeline.
        </p>
      )}
      {!data && !error && <p className="mt-3 text-[13px] text-muted-foreground">Carregando...</p>}
      {data?.itens.length === 0 && (
        <p className="mt-3 font-secondary text-[13px] text-muted-foreground">Nenhum talento salvo. Salve alguém na lista abaixo para acompanhar.</p>
      )}
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {data?.itens.map((item) => (
          <Item key={item.talento.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
