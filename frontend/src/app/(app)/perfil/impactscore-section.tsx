"use client";

import useSWR from "swr";
import { ContentCard } from "@/components/ui/content-card";
import { formatMedia } from "@/lib/avaliacoes";
import { chaveImpactScore, getImpactScore, rotuloImpactScore } from "@/lib/impactscore";
import type { User } from "@/types/user";
import { SectionTitle } from "./section-title";

// ImpactScore no próprio perfil, com o detalhamento (só o dono o recebe). Se a API falhar, a seção não aparece.
export function ImpactScoreSection({ user }: { user: User }) {
  const { data } = useSWR(chaveImpactScore(user.id), () => getImpactScore(user.id));
  if (!data) return null;
  const partes = data.detalhe
    ? [
        { rotulo: "Técnica", valor: formatMedia(data.detalhe.tecnica) },
        { rotulo: "Comportamental", valor: formatMedia(data.detalhe.comportamental) },
        { rotulo: `Volume (${data.detalhe.interacoes} concluídos)`, valor: formatMedia(data.detalhe.volume) },
      ]
    : [];

  return (
    <section aria-label="ImpactScore" className="mt-[27px]">
      <SectionTitle title="ImpactScore" />
      <ContentCard className="mt-[16px] px-4 py-3">
        <p className="text-center text-[24px] font-semibold text-foreground">{rotuloImpactScore(data)}</p>
        <p className="mt-1 text-center font-secondary text-[12px] text-muted-foreground">
          {data.novoTalento
            ? `O número aparece a partir de 3 avaliações. Você tem ${data.avaliacoes}.`
            : "De 1 a 5, a partir das avaliações técnicas, comportamentais e do volume concluído."}
        </p>
        <dl className="mt-3 grid grid-cols-3 text-center">
          {partes.map((p) => (
            <div key={p.rotulo} className="flex flex-col-reverse">
              <dt className="text-[11px] text-foreground/90 sm:text-[13px]">{p.rotulo}</dt>
              <dd className="text-[16px] text-foreground sm:text-[18px]">{p.valor}</dd>
            </div>
          ))}
        </dl>
      </ContentCard>
    </section>
  );
}
