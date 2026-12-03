"use client";

import useSWR from "swr";
import { Colmeia } from "@/components/app/colmeia";
import { SectionHeader } from "@/components/app/section-header";
import { TransitionLink } from "@/components/motion/page-transition";
import { ctaButtonClass } from "@/components/ui/cta-button";
import { GUIA_ESSENCIAL } from "@/lib/destaques";
import { chaveProximosEventos, getProximosEventos } from "@/lib/postagens";

const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit" });
const mes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC", month: "short" }).replace(".", "");

// Os próximos eventos publicados na Comunidade (Fase 19B): o mais perto em destaque, os outros em lista.
// Sem evento, o convite a publicar. Embaixo, o guia editorial.
export function Eventos() {
  const { data: eventos, error } = useSWR(chaveProximosEventos, getProximosEventos);
  const [primeiro, ...outros] = eventos ?? [];

  return (
    <section aria-label="Eventos">
      <SectionHeader title="Próximo evento" />
      {primeiro && (
        <article className="painel relative mt-3 overflow-hidden p-4">
          <div className="capa-fundo opacity-30">
            <Colmeia semente={7} colunas={14} linhas={7} />
          </div>
          <div className="relative">
            <p className="flex items-baseline gap-2 text-accent-text">
              <span className="font-jersey-25 text-[58px] leading-[0.9]">{dia(primeiro.dataEvento!)}</span>
              <span className="font-jersey-20 text-[23px]">{mes(primeiro.dataEvento!)}</span>
            </p>
            <h3 className="mt-2 font-jersey-25 text-[23px] leading-[1.1] text-foreground">{primeiro.titulo ?? "Evento"}</h3>
            <p className="mt-1 line-clamp-3 text-[16px] text-foreground-secondary">
              {primeiro.conteudo} Publicado por {primeiro.autor.fullName}.
            </p>
            <TransitionLink href="/comunidade" className={`${ctaButtonClass} mt-3`}>
              Ver evento
            </TransitionLink>
          </div>
        </article>
      )}
      {outros.map((e) => (
        <article key={e.id} className="painel mt-2 flex items-center justify-between gap-3 px-4 py-2.5">
          <h3 className="min-w-0 truncate text-[17px] text-foreground">{e.titulo ?? "Evento"}</h3>
          <span className="shrink-0 text-[15px] text-accent-text">
            {dia(e.dataEvento!)} {mes(e.dataEvento!)}
          </span>
        </article>
      ))}
      {(eventos?.length === 0 || error) && (
        <article className="painel mt-3 p-4">
          <h3 className="text-[19px] text-foreground">Sem eventos</h3>
          <p className="mt-1 text-[16px] text-muted-foreground">
            Nenhum evento marcado por enquanto. Colaboradores e empresas podem publicar o primeiro na Comunidade.
          </p>
          <TransitionLink href="/comunidade" className={`${ctaButtonClass} bt-fraco mt-3`}>
            Publicar
          </TransitionLink>
        </article>
      )}
      <article className="painel mt-2 p-4">
        <h3 className="text-[19px] text-foreground">{GUIA_ESSENCIAL.titulo}</h3>
        <p className="mt-1 text-[16px] text-muted-foreground">{GUIA_ESSENCIAL.descricao}</p>
        <TransitionLink href={GUIA_ESSENCIAL.href} className="mt-2 inline-block text-[16px] text-accent-text hover:text-foreground">
          {GUIA_ESSENCIAL.cta}
        </TransitionLink>
      </article>
    </section>
  );
}
