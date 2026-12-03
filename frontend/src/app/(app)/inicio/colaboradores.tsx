"use client";

import { useState } from "react";
import useSWR from "swr";
import { Avatar } from "@/components/app/avatar";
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
        {pessoa.avaliacoes < 3 && <span className="text-[12px] text-accent-text">Novo talento</span>}
      </div>
      {pessoa.qualidades.length > 0 && <p className="mt-3 font-secondary text-[13px] text-foreground-secondary">{pessoa.qualidades.join(", ")}</p>}
      <dl className="mt-4 grid grid-cols-3 text-center">
        {numeros.map((n) => (
          <div key={n.rotulo} className="flex flex-col-reverse">
            <dt className="text-[11px] text-muted-foreground">{n.rotulo}</dt>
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
    <section className="mt-[12px] sm:mt-10 xl:col-start-1 xl:mt-0">
      <h2 className="text-[15px] text-foreground-secondary sm:text-[18px] lg:text-[20px]">Colaboradores Recentes</h2>
      <ul className="mt-[25px] flex min-h-[60px] items-center justify-between sm:min-h-[72px] sm:justify-start sm:gap-8 xl:gap-6">
        {data?.slice(0, 6).map((pessoa, i) => (
          // 4 avatares; 6 a partir de 1400px (designs/New Início - Desktop.png, 1440px). Entre 1280 e 1399px
          // a coluna esquerda das 2 colunas tem ~530px: 6 avatares (552px) empurrariam o "Ver mais..." para fora
          <li key={pessoa.id} className={cn(i >= 4 && "hidden min-[1400px]:block")}>
            <button type="button" onClick={() => setAberto(pessoa)} aria-label={`Ver ${pessoa.fullName}`} className="rounded-full">
              <Avatar nome={pessoa.fullName} src={pessoa.urlPhoto} size={60} className="sm:size-[72px]!" />
            </button>
          </li>
        ))}
        {data?.length === 0 && <li className="font-secondary text-[13px] text-muted-foreground">Ainda não há colaboradores.</li>}
        <li>
          <TransitionLink href="/comunidade" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:text-[15px]">
            Ver mais...
          </TransitionLink>
        </li>
      </ul>
      {aberto && <ResumoDialog pessoa={aberto} onFechar={() => setAberto(null)} />}
    </section>
  );
}
