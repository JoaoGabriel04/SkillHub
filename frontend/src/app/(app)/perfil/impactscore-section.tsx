"use client";

import useSWR from "swr";
import { ContentCard } from "@/components/ui/content-card";
import { formatMedia } from "@/lib/avaliacoes";
import { chaveImpactScore, getImpactScore, rotuloImpactScore } from "@/lib/impactscore";
import { cn } from "@/lib/utils";
import type { User } from "@/types/user";
import { SectionTitle } from "./section-title";

// ImpactScore no próprio perfil, com o detalhamento (só o dono o recebe). Se a API falhar, a seção não aparece.
export function ImpactScoreSection({ user }: { user: User }) {
  const { data } = useSWR(chaveImpactScore(user.id), () => getImpactScore(user.id));
  if (!data) return null;
  const partes = data.detalhe
    ? [
        { rotulo: "Técnica", valor: data.detalhe.tecnica },
        { rotulo: "Comportamental", valor: data.detalhe.comportamental },
        { rotulo: `Volume (${data.detalhe.interacoes} concluídos)`, valor: data.detalhe.volume },
      ]
    : [];
  const acesos = data.nota === null ? 0 : Math.round((data.nota / 5) * 12);

  return (
    <section aria-label="ImpactScore">
      <SectionTitle title="ImpactScore" />
      <ContentCard className="mt-3 px-4 py-4 text-center">
        <div className="relative mx-auto size-[190px]">
          {Array.from({ length: 12 }, (_, i) => {
            const angulo = ((30 * i - 90) * Math.PI) / 180;
            return (
              <span
                key={i}
                aria-hidden
                className={cn("hexa absolute h-[32px] w-[28px]", i < acesos ? "grad-hexa" : "bg-(--celula-apagada)")}
                style={{ left: 81 + 78 * Math.cos(angulo), top: 79 + 78 * Math.sin(angulo) }}
              />
            );
          })}
          <p className={cn("absolute inset-0 flex items-center justify-center px-9 font-jersey-25 leading-none text-foreground", data.nota === null ? "text-[24px]" : "text-[52px]")}>
            {rotuloImpactScore(data)}
          </p>
        </div>
        <p className="mt-2 text-[18px] text-muted-foreground">
          {data.novoTalento
            ? `O número aparece a partir de 3 avaliações. Você tem ${data.avaliacoes}.`
            : "De 1 a 5, a partir das avaliações técnicas, comportamentais e do volume concluído."}
        </p>
        <dl className="mt-3 flex flex-col gap-2.5 text-left">
          {partes.map((p) => (
            <div key={p.rotulo} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2">
              <dt className="text-[18px] text-muted-foreground">{p.rotulo}</dt>
              <dd className="font-jersey-25 text-[19px] text-foreground">{formatMedia(p.valor)}</dd>
              <span aria-hidden className="barra-nota col-span-2">
                <span style={{ width: `${((p.valor ?? 0) / 5) * 100}%` }} />
              </span>
            </div>
          ))}
        </dl>
      </ContentCard>
    </section>
  );
}
