"use client";

import useSWR from "swr";
import { SectionHeader } from "@/components/app/section-header";
import { ServicoCard } from "@/components/app/servico-card";
import { ServicoCardEsqueleto } from "@/components/app/servico-card-esqueleto";
import { TransitionLink } from "@/components/motion/page-transition";
import { chaveServicos, getServicos, type FiltrosServicos } from "@/lib/servicos";

const FILTROS: FiltrosServicos = { limit: 3 };

// Os pedidos mais recentes (Fase 17A). Esqueleto ao carregar; sem pedidos (ou se a API falhar), a seção não
// aparece. A lista completa, com erro e "tentar de novo", fica em /servicos.
export function ServicosRecentes() {
  const { data: servicos, isLoading } = useSWR(chaveServicos(FILTROS), ([, filtros]) => getServicos(filtros));
  if (!isLoading && !servicos?.length) return null;

  return (
    <section aria-label="Serviços">
      <SectionHeader
        title="Serviços"
        acao={
          <TransitionLink href="/servicos" aria-label="Ver todos os serviços" className="text-[17px] text-muted-foreground transition-colors hover:text-accent-text">
            Ver tudo
          </TransitionLink>
        }
      />
      <ul className="mt-3 flex flex-col gap-2">
        {!servicos
          ? [0, 1, 2].map((i) => (
              <li key={i}>
                <ServicoCardEsqueleto />
              </li>
            ))
          : servicos.map((servico) => (
              <li key={servico.id}>
                <ServicoCard servico={servico} />
              </li>
            ))}
      </ul>
    </section>
  );
}
