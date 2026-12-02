"use client";

import { useState } from "react";
import useSWRInfinite from "swr/infinite";
import { toast } from "sonner";
import { Avatar } from "@/components/app/avatar";
import { ChipRow } from "@/components/app/chip-row";
import { NovaPostagemDialog } from "@/components/app/nova-postagem-dialog";
import { PageTitle } from "@/components/app/page-title";
import { SearchBar } from "@/components/app/search-bar";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { CtaButton } from "@/components/ui/cta-button";
import { GlassCard } from "@/components/ui/glass-card";
import { getApiErrorMessage } from "@/lib/api";
import { excluirPostagem, getPostagens, TAGS_COMUNIDADE, type PaginaPostagens, type Postagem, type TagComunidade } from "@/lib/postagens";
import { cn } from "@/lib/utils";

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
    <button type="button" onClick={() => onExcluir(postagem)} className="shrink-0 self-end text-[11px] text-danger hover:underline sm:text-[12px]">
      Excluir
    </button>
  );
}

// designs/New Comunidade.png. Fase 19A: postagens reais, com busca e tag filtradas no servidor.
export default function ComunidadePage() {
  const [busca, setBusca] = useState("");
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
  const feed = doTipo("feed");
  const duvidas = doTipo("duvida");
  const eventos = doTipo("evento").sort((a, b) => a.dataEvento!.localeCompare(b.dataEvento!));
  const historias = doTipo("historia");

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
      <PageTitle>Comunidade</PageTitle>
      <SearchBar value={busca} onChange={setBusca} placeholder="ex: Eventos" label="Buscar na comunidade" className="mt-[33px] sm:mt-8" />

      <ChipRow label="Tags" className="mt-[15px] gap-[10px] sm:mt-5">
        {TAGS_COMUNIDADE.map((t) => (
          <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)} className="shrink-0">
            <GlassCard
              className={cn(
                "flex h-[29px] items-center rounded-[5px] px-[10px] text-[15px] text-foreground-secondary transition-colors hover:text-foreground sm:h-[34px] sm:px-3 lg:h-9 lg:text-[16px]",
                tag === t && "border-accent/70 text-foreground"
              )}
            >
              {t}
            </GlassCard>
          </button>
        ))}
      </ChipRow>

      <div className="mt-4 flex justify-end">
        <CtaButton onClick={() => setCriando(true)} className="h-9 px-4">
          Nova postagem
        </CtaButton>
      </div>
      {criando && <NovaPostagemDialog onClose={() => setCriando(false)} onCriada={() => mutate()} />}

      {error && (
        <div role="alert" className="mt-12 flex flex-col items-center gap-3">
          <p className="font-secondary text-[13px] text-muted-foreground">Não foi possível carregar a comunidade.</p>
          <CtaButton onClick={() => mutate()} className="h-8 px-4">
            Tentar de novo
          </CtaButton>
        </div>
      )}
      {!paginas && !error && <p className="mt-12 text-center font-secondary text-[13px] text-muted-foreground">Carregando…</p>}
      {paginas && postagens.length === 0 && (
        <p className="mt-12 text-center font-secondary text-[13px] text-muted-foreground sm:text-[15px]">Nenhuma postagem encontrada.</p>
      )}

      {feed.length > 0 && (
        <section aria-label="Feed de Postagens" className="mt-[20px] sm:mt-8">
          <SectionHeader title="Feed de Postagens" />
          <div className="mt-[10px] grid gap-[12px] sm:mt-4">
            {feed.map((p) => (
              <ContentCard key={p.id} className="flex flex-col gap-[14px] px-[12px] pt-[12px] pb-[10px] sm:gap-4 sm:p-5">
                <p className="font-secondary text-[12px] leading-[1.35] whitespace-pre-line text-foreground-secondary sm:text-[14px] lg:text-[15px]">{p.conteudo}</p>
                <div className="flex items-center gap-2 font-secondary">
                  <Avatar nome={p.autor.fullName} src={p.autor.urlPhoto} size={30} className="sm:size-10!" />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground sm:text-[12px]">
                    {p.autor.fullName}, {haQuanto(p.createdAt)}
                  </span>
                  <Excluir postagem={p} onExcluir={excluir} />
                </div>
              </ContentCard>
            ))}
          </div>
        </section>
      )}

      {(duvidas.length > 0 || eventos.length > 0) && (
        <div className="mt-[25px] grid grid-cols-2 gap-[21px] sm:mt-10 sm:gap-8">
          <section aria-label="Dúvidas">
            <SectionHeader title="Dúvidas" />
            <ul className="mt-[10px] flex flex-col gap-[12px] sm:mt-4">
              {duvidas.map((p) => (
                <li key={p.id}>
                  <ContentCard className="flex flex-col px-[6px] pt-[5px] pb-[4px] font-secondary sm:px-3 sm:py-2.5">
                    <h3 className="line-clamp-2 text-[11px] leading-[1.3] font-semibold text-foreground sm:text-[14px] lg:text-[15px]">{p.titulo}</h3>
                    <p className="mt-[3px] flex justify-between gap-2 text-[8px] text-muted-foreground sm:mt-1 sm:text-[11px] lg:text-[12px]">
                      <span className="truncate">{p.autor.fullName}</span>
                      <span className="shrink-0">{haQuanto(p.createdAt)}</span>
                    </p>
                    <Excluir postagem={p} onExcluir={excluir} />
                  </ContentCard>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label="Eventos">
            <SectionHeader title="Eventos" />
            <ul className="mt-[10px] flex flex-col gap-[10px] sm:mt-4 sm:gap-3">
              {eventos.map((p) => (
                <li key={p.id}>
                  <ContentCard className="flex min-h-[22px] items-center gap-[6px] px-[10px] font-secondary sm:min-h-9 sm:gap-2.5 sm:px-3.5">
                    <span aria-hidden className="size-[4px] shrink-0 rounded-full bg-foreground sm:size-[6px]" />
                    <h3 className="min-w-0 flex-1 truncate text-[11px] font-semibold text-foreground sm:text-[14px] lg:text-[15px]">{p.titulo}</h3>
                    <time dateTime={p.dataEvento!} className="shrink-0 text-[8px] text-foreground sm:text-[12px]">
                      {formatData(p.dataEvento!)}
                    </time>
                    <Excluir postagem={p} onExcluir={excluir} />
                  </ContentCard>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {historias.length > 0 && (
        <section aria-label="Histórias de sucesso" className="mt-[25px] sm:mt-10">
          <SectionHeader title="Histórias de sucesso" />
          <div className="mt-[10px] grid gap-[12px] sm:mt-4">
            {historias.map((p) => (
              <ContentCard key={p.id} className="flex flex-col px-[18px] pt-[8px] pb-[12px] font-secondary sm:px-6 sm:pt-4 sm:pb-5">
                <div className="flex items-center gap-[8px]">
                  <Avatar nome={p.autor.fullName} src={p.autor.urlPhoto} size={38} className="sm:size-12!" />
                  <h3 className="text-[14px] font-semibold text-foreground sm:text-[17px] lg:text-[18px]">{p.titulo}</h3>
                </div>
                <p className="mt-[10px] line-clamp-4 text-[12px] leading-[1.35] text-foreground-secondary sm:mt-3 sm:text-[14px] lg:text-[15px]">{p.conteudo}</p>
                <Excluir postagem={p} onExcluir={excluir} />
              </ContentCard>
            ))}
          </div>
        </section>
      )}

      {temMais && (
        <div className="mt-6 flex justify-center">
          <CtaButton onClick={() => setSize(size + 1)} className="h-9 px-4">
            Carregar mais
          </CtaButton>
        </div>
      )}
    </main>
  );
}
