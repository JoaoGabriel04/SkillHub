"use client";

import useSWR from "swr";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBook, faCalendarDay, faPlus } from "@fortawesome/free-solid-svg-icons";
import { ScrollRow } from "@/components/app/scroll-row";
import { TransitionLink } from "@/components/motion/page-transition";
import { ctaButtonClass } from "@/components/ui/cta-button";
import { EVENTO_FUNDOS, type EventoFundo } from "@/lib/brand";
import { GUIA_ESSENCIAL } from "@/lib/destaques";
import { chaveProximosEventos, getProximosEventos } from "@/lib/postagens";
import { cn } from "@/lib/utils";

type Banner = { id: string; titulo: string; descricao: string; cta: string; href: string; icon: IconDefinition };

const FUNDOS = Object.keys(EVENTO_FUNDOS) as EventoFundo[];
const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });

// Fase 19B: os próximos eventos publicados na Comunidade, mais o guia editorial. Sem evento, o convite a publicar.
export function Eventos() {
  const { data: eventos, error } = useSWR(chaveProximosEventos, getProximosEventos);

  const banners: Banner[] = (eventos ?? []).map((e) => ({
    id: e.id,
    titulo: e.titulo ?? "Evento",
    descricao: `${data(e.dataEvento!)}, por ${e.autor.fullName}. ${e.conteudo}`,
    cta: "Ver evento",
    href: "/comunidade",
    icon: faCalendarDay,
  }));
  if (eventos?.length === 0 || error)
    banners.push({
      id: "sem-evento",
      titulo: "Sem eventos",
      descricao: "Nenhum evento marcado por enquanto. Colaboradores e empresas podem publicar o primeiro na Comunidade.",
      cta: "Publicar",
      href: "/comunidade",
      icon: faPlus,
    });
  banners.push({ id: "guia", ...GUIA_ESSENCIAL, icon: faBook });

  return (
    // a chave refaz o carrossel quando os eventos chegam, para os pontos baterem com os itens
    <ScrollRow key={banners.length} label="Eventos" dots className="mt-[4px] sm:mt-5 xl:mt-8">
      {banners.map((banner, i) => {
        const fundo = EVENTO_FUNDOS[FUNDOS[i % FUNDOS.length]];
        return (
          <article
            key={banner.id}
            className="flex h-[132px] w-[86%] max-w-[341px] items-center gap-4 rounded-[10px] bg-surface py-[15px] pr-[11px] pl-[14px] shadow-(--shadow-raised) sm:h-[156px] sm:w-[400px] sm:max-w-none sm:gap-5 sm:py-5 sm:pr-4 sm:pl-5 lg:w-[440px] xl:h-[208px] xl:w-full xl:gap-8 xl:p-8"
          >
            <div className="flex h-full min-w-0 flex-1 flex-col xl:justify-center">
              <h2 className="truncate text-[18px] leading-tight font-bold text-foreground sm:text-[21px] xl:text-[24px]">{banner.titulo}</h2>
              <p className="mt-[9px] line-clamp-3 text-[10.5px] leading-[1.2] text-foreground-secondary sm:text-[13px] xl:mt-4 xl:text-[15px]">
                {banner.descricao}
              </p>
              <TransitionLink
                href={banner.href}
                className={cn(ctaButtonClass, "mt-auto flex w-[89px] justify-center py-[4px] sm:w-[110px] sm:py-[6px] sm:text-[13px] xl:mt-6")}
              >
                {banner.cta}
              </TransitionLink>
            </div>
            <div
              aria-hidden
              className={cn(
                "flex h-[101px] w-[85px] shrink-0 items-center justify-center rounded-[6px] sm:h-[116px] sm:w-[100px] xl:h-[152px] xl:w-[128px] xl:rounded-[8px]",
                fundo.fundo,
                fundo.icone
              )}
            >
              <FontAwesomeIcon icon={banner.icon} className="text-[34px] opacity-90 xl:text-[48px]" />
            </div>
          </article>
        );
      })}
    </ScrollRow>
  );
}
