"use client";

import { useState } from "react";
import useSWRInfinite from "swr/infinite";
import { toast } from "sonner";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { Avatar } from "@/components/app/avatar";
import { ChipRow } from "@/components/app/chip-row";
import { NovaPostagemDialog } from "@/components/app/nova-postagem-dialog";
import { PageTitle } from "@/components/app/page-title";
import { SectionHeader } from "@/components/app/section-header";
import { CtaButton } from "@/components/ui/cta-button";
import { getApiErrorMessage } from "@/lib/api";
import { excluirPostagem, getPostagens, TAGS_COMUNIDADE, type PaginaPostagens, type Postagem, type TagComunidade } from "@/lib/postagens";
import { useBusca } from "@/stores/busca-store";

const tempoRelativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

// "há 30 minutos", "há 1 hora", "há 2 dias"
function haQuanto(iso: string) {
  const minutos = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (Math.abs(minutos) < 60) return tempoRelativo.format(minutos, "minute");
  const horas = Math.round(minutos / 60);
  if (Math.abs(horas) < 24) return tempoRelativo.format(horas, "hour");
  return tempoRelativo.format(Math.round(horas / 24), "day");
}

const formatData = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });

function Excluir({ postagem, onExcluir }: { postagem: Postagem; onExcluir: (p: Postagem) => void }) {
  if (!postagem.minha) return null;
  return (
    <button type="button" onClick={() => onExcluir(postagem)} className="ml-auto shrink-0 text-[15px] text-danger hover:underline">
      Excluir
    </button>
  );
}

function Post({ p, tipo, onExcluir }: { p: Postagem; tipo: string; onExcluir: (p: Postagem) => void }) {
  return (
    <article className="painel flex gap-3.5 p-4 transition-colors hover:border-(--linha-forte)">
      <Avatar nome={p.autor.fullName} src={p.autor.urlPhoto} size={38} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 text-[15px] text-muted-foreground">
          <span className="text-[17px] text-foreground">{p.autor.fullName}</span>
          <span className="border border-accent px-2 text-accent-text">{tipo}</span>
          <span>{haQuanto(p.createdAt)}</span>
          <Excluir postagem={p} onExcluir={onExcluir} />
        </div>
        {p.titulo && <h3 className="mt-1.5 font-jersey-25 text-[23px] leading-[1.15] text-foreground">{p.titulo}</h3>}
        <p className="mt-1 line-clamp-6 text-[17px] break-words whitespace-pre-line text-foreground-secondary">{p.conteudo}</p>
      </div>
    </article>
  );
}

// designs "Trilho": capa, tags e "Nova postagem"; as postagens à esquerda e os eventos ao lado.
// Fase 19A: postagens reais, com busca e tag filtradas no servidor.
export default function ComunidadePage() {
  const [busca] = useBusca("/comunidade");
  const [tag, setTag] = useState<TagComunidade | null>(null);
  const [criando, setCriando] = useState(false);
  const { data: paginas, error, size, setSize, mutate } = useSWRInfinite(
    (i, anterior: PaginaPostagens | null) =>
      anterior && !anterior.nextCursor ? null : (["postagens", busca.trim(), tag, anterior?.nextCursor ?? null] as const),
    ([, termo, filtroTag, cursor]) => getPostagens({ busca: termo, tag: filtroTag, cursor }),
    { keepPreviousData: true }
  );

  const postagens = paginas?.flatMap((p) => p.postagens) ?? [];
  const temMais = !!paginas?.[paginas.length - 1]?.nextCursor;
  const doTipo = (tipo: Postagem["tipo"]) => postagens.filter((p) => p.tipo === tipo);
  const eventos = doTipo("evento").sort((a, b) => a.dataEvento!.localeCompare(b.dataEvento!));
  const grupos = [
    { titulo: "Feed de Postagens", tipo: "Postagem", itens: doTipo("feed") },
    { titulo: "Dúvidas", tipo: "Dúvida", itens: doTipo("duvida") },
    { titulo: "Histórias de sucesso", tipo: "História", itens: doTipo("historia") },
  ].filter((g) => g.itens.length > 0);

  async function excluir(p: Postagem) {
    if (!window.confirm("Excluir esta postagem?")) return;
    try {
      await excluirPostagem(p.id);
      await mutate();
      toast.success("Postagem excluída");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Não foi possível excluir."));
    }
  }

  return (
    <main className="pb-4">
      <PageTitle sub="Dúvidas, histórias e eventos de quem usa o SkillHub.">Comunidade</PageTitle>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <ChipRow label="Tags" className="gap-2">
          {TAGS_COMUNIDADE.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} data-ativo={tag === t ? "" : undefined} onClick={() => setTag(tag === t ? null : t)} className="chip">
              {t}
            </button>
          ))}
        </ChipRow>
        <CtaButton onClick={() => setCriando(true)}>
          <FontAwesomeIcon icon={faPlus} className="text-[12px]" />
          Nova postagem
        </CtaButton>
      </div>
      {criando && <NovaPostagemDialog onClose={() => setCriando(false)} onCriada={() => mutate()} />}

      {error && (
        <div role="alert" className="mt-12 flex flex-col items-center gap-3">
          <p className="text-[17px] text-muted-foreground">Não foi possível carregar a comunidade.</p>
          <CtaButton onClick={() => mutate()}>Tentar de novo</CtaButton>
        </div>
      )}
      {!paginas && !error && <p className="mt-12 text-center text-[17px] text-muted-foreground">Carregando…</p>}
      {paginas && postagens.length === 0 && <p className="mt-12 text-center text-[17px] text-muted-foreground">Nenhuma postagem encontrada.</p>}

      {postagens.length > 0 && (
        <div className="mt-5 grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_312px]">
          <div className="flex min-w-0 flex-col gap-7">
            {grupos.map((g) => (
              <section key={g.titulo} aria-label={g.titulo}>
                <SectionHeader title={g.titulo} />
                <div className="mt-3 flex flex-col gap-2.5">
                  {g.itens.map((p) => (
                    <Post key={p.id} p={p} tipo={g.tipo} onExcluir={excluir} />
                  ))}
                </div>
              </section>
            ))}
          </div>
          {eventos.length > 0 && (
            <aside className="order-first xl:order-none">
              <section aria-label="Eventos">
                <SectionHeader title="Eventos" />
                <ul className="mt-3 flex flex-col gap-2">
                  {eventos.map((p) => (
                    <li key={p.id} className="painel px-4 py-3">
                      <time dateTime={p.dataEvento!} className="font-jersey-25 text-[21px] text-accent-text">
                        {formatData(p.dataEvento!)}
                      </time>
                      <h3 className="text-[19px] leading-tight text-foreground">{p.titulo}</h3>
                      <p className="mt-1 line-clamp-3 text-[16px] text-foreground-secondary">{p.conteudo}</p>
                      <div className="flex items-center gap-2 text-[15px] text-muted-foreground">
                        <span className="truncate">{p.autor.fullName}</span>
                        <Excluir postagem={p} onExcluir={excluir} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
          )}
        </div>
      )}

      {temMais && (
        <div className="mt-6 flex justify-center">
          <CtaButton onClick={() => setSize(size + 1)}>Carregar mais</CtaButton>
        </div>
      )}
    </main>
  );
}
