"use client";

import { useState } from "react";
import useSWR from "swr";
import { Avatar } from "@/components/app/avatar";
import { SectionHeader } from "@/components/app/section-header";
import { ProfileDialog } from "@/components/app/perfil/profile-dialog";
import { TransitionLink } from "@/components/motion/page-transition";
import { formatMedia } from "@/lib/avaliacoes";
import { chaveImpactScore, getImpactScore, rotuloImpactScore } from "@/lib/impactscore";
import { chaveColaboradores, getColaboradores, type Colaborador } from "@/lib/colaboradores";
import { cn } from "@/lib/utils";

function ResumoDialog({ pessoa, onFechar }: { pessoa: Colaborador; onFechar: () => void }) {
  const indice = useSWR(chaveImpactScore(pessoa.id), () => getImpactScore(pessoa.id));
  const numeros = [
    { rotulo: "Avaliação média", valor: formatMedia(pessoa.media) },
    { rotulo: "Avaliações", valor: String(pessoa.avaliacoes) },
    { rotulo: "ImpactScore", valor: indice.data ? rotuloImpactScore(indice.data) : "–" },
  ];

  return (
    <ProfileDialog
      open
      onOpenChange={(o) => !o && onFechar()}
      title={pessoa.fullName}
      description={pessoa.cidade ? `Colaborador em ${pessoa.cidade}` : "Colaborador"}
      error={null}
    >
      <div className="flex items-center gap-3">
        <Avatar nome={pessoa.fullName} src={pessoa.urlPhoto} size={48} />
        {pessoa.avaliacoes < 3 && <span className="text-[15px] text-accent-text">Novo talento</span>}
      </div>
      {pessoa.qualidades.length > 0 && <p className="mt-3 text-[16px] text-foreground-secondary">{pessoa.qualidades.join(", ")}</p>}
      <dl className="mt-4 grid grid-cols-3 text-center">
        {numeros.map((n) => (
          <div key={n.rotulo} className="flex flex-col-reverse">
            <dt className="text-[14px] text-muted-foreground">{n.rotulo}</dt>
            <dd className="text-[16px] text-foreground">{n.valor}</dd>
          </div>
        ))}
      </dl>
    </ProfileDialog>
  );
}

// Fase 19B: os colaboradores cadastrados mais recentemente (sem ranking). Só nome, foto, qualidades e cidade.
export function Colaboradores() {
  const { data } = useSWR(chaveColaboradores, getColaboradores);
  const [aberto, setAberto] = useState<Colaborador | null>(null);

  return (
    <section aria-label="Colaboradores recentes">
      <SectionHeader title="Colaboradores recentes" />
      {/* duas fileiras encaixadas, como as células do logo */}
      <ul className="mx-auto mt-4 flex max-w-[300px] flex-wrap justify-center gap-x-2">
        {data?.slice(0, 7).map((pessoa, i) => (
          <li key={pessoa.id} className={cn("transition-transform duration-300 hover:z-10 hover:scale-[1.15]", i >= 4 && "-mt-3.5")}>
            <button type="button" onClick={() => setAberto(pessoa)} aria-label={`Ver ${pessoa.fullName}`} title={pessoa.fullName} className="flex">
              <Avatar nome={pessoa.fullName} src={pessoa.urlPhoto} size={60} />
            </button>
          </li>
        ))}
        {data?.length === 0 && <li className="text-[16px] text-muted-foreground">Ainda não há colaboradores.</li>}
      </ul>
      <p className="mt-3 text-center">
        <TransitionLink href="/comunidade" className="text-[16px] text-muted-foreground transition-colors hover:text-accent-text">
          Ver mais...
        </TransitionLink>
      </p>
      {aberto && <ResumoDialog pessoa={aberto} onFechar={() => setAberto(null)} />}
    </section>
  );
}
