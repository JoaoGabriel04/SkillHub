"use client";

import { useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBagShopping } from "@fortawesome/free-solid-svg-icons";
import { Colmeia } from "@/components/app/colmeia";
import { ProdutoModais, type ModalProduto } from "@/components/app/produto-detalhe-dialog";
import { cn } from "@/lib/utils";
import type { ProdutoResumo } from "@/types/produto";

// "Pausado" (só nos seus produtos) ou "Esgotado" (estoque 0: continua visível, Fase 18, decisão 5)
function etiquetaDoCard(produto: ProdutoResumo) {
  if (produto.status === "Pausado") return "Pausado";
  if (produto.estoque === 0) return "Esgotado";
  return null;
}

// Card de produto: a foto (sem foto, colmeia com um selo hexagonal), nome, vendedor e preço.
// O clique abre o detalhe (Fase 18A).
// acimaDaDobra: os primeiros cards da página carregam a foto sem lazy (é a maior imagem visível, o LCP)
export function ProdutoCard({ produto, className, acimaDaDobra }: { produto: ProdutoResumo; className?: string; acimaDaDobra?: boolean }) {
  const [modal, setModal] = useState<ModalProduto>(null);
  const etiqueta = etiquetaDoCard(produto);
  return (
    <>
      <button type="button" onClick={() => setModal("detalhe")} className={cn("produto group flex w-[190px] flex-col text-left sm:w-[220px] lg:w-[240px]", className)}>
        <span className="relative flex h-[135px] w-full items-center justify-center overflow-hidden bg-surface-2 sm:h-[150px]">
          {produto.capaUrl ? (
            <Image
              src={produto.capaUrl}
              alt={produto.nome}
              fill
              loading={acimaDaDobra ? "eager" : undefined}
              sizes="(min-width: 1024px) 260px, (min-width: 640px) 220px, 190px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <>
              <span className="capa-fundo opacity-30">
                <Colmeia semente={[...produto.nome].length + 60} colunas={12} linhas={7} />
              </span>
              <span aria-hidden className="produto-selo hexa grad-hexa relative flex h-[76px] w-[66px] items-center justify-center text-accent-foreground">
                <FontAwesomeIcon icon={faBagShopping} className="text-[28px]" />
              </span>
            </>
          )}
          {etiqueta && <span className="absolute top-2 left-2 border border-accent bg-background px-2 text-[15px] text-accent-text">{etiqueta}</span>}
        </span>
        <span className="flex w-full flex-col px-3 py-2.5">
          <span data-nome className="truncate text-[18px] leading-tight text-foreground">{produto.nome}</span>
          <span className="truncate text-[15px] text-muted-foreground">{produto.vendedor.fullName}</span>
          <span className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-[15px] text-muted-foreground">
              <span className="mr-1 font-jersey-25 text-[26px] leading-none text-foreground">{produto.preco}</span>
              {produto.preco === 1 ? "crédito" : "créditos"}
            </span>
            <span className="text-[15px] text-muted-foreground transition-colors group-hover:text-accent-text">Ver detalhes</span>
          </span>
        </span>
      </button>
      <ProdutoModais produto={produto} modal={modal} onModal={setModal} />
    </>
  );
}
