"use client";

import useSWR from "swr";
import { ProdutoCard } from "@/components/app/produto-card";
import { ProdutoCardEsqueleto } from "@/components/app/produto-card-esqueleto";
import { SectionHeader } from "@/components/app/section-header";
import { TransitionLink } from "@/components/motion/page-transition";
import { chaveProdutos, getProdutos, type FiltrosProdutos } from "@/lib/produtos";

const FILTROS: FiltrosProdutos = { limit: 3 };

// Produtos mais recentes de outros vendedores (Fase 18A). Esqueleto ao carregar; sem produtos (ou se a API
// falhar), a seção não aparece, como a de Serviços.
export function ProdutosRelevantes() {
  const { data: produtos, isLoading } = useSWR(chaveProdutos(FILTROS), ([, filtros]) => getProdutos(filtros));
  if (!isLoading && !produtos?.length) return null;

  return (
    <section aria-label="Produtos">
      <SectionHeader
        title="Produtos em destaque"
        acao={
          <TransitionLink href="/produtos" aria-label="Ver todos os produtos" className="text-[17px] text-muted-foreground transition-colors hover:text-accent-text">
            Ver tudo
          </TransitionLink>
        }
      />
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {!produtos
          ? [0, 1, 2].map((i) => <ProdutoCardEsqueleto key={i} className="w-full" />)
          : produtos.map((produto, i) => <ProdutoCard key={produto.id} produto={produto} className="w-full" acimaDaDobra={i < 3} />)}
      </div>
    </section>
  );
}
