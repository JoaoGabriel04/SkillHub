"use client";

import { useState } from "react";
import { mutate } from "swr";
import { ShoppingCart } from "lucide-react";
import { CarrinhoDialog, chaveCarrinho } from "@/components/app/carrinho-dialog";
import { CheckoutDialog, type ItemParaComprar } from "@/components/app/checkout-dialog";
import { useAuthStore } from "@/stores/auth-store";
import { useCarrinho, useCarrinhoStore } from "@/stores/carrinho-store";

// Botão do carrinho no título de Produtos (Fase 18B), com a contagem de itens. Abre o carrinho e, dele, o checkout.
export function BotaoCarrinho() {
  const usuarioId = useAuthStore((s) => s.user?.id);
  const itens = useCarrinho(usuarioId);
  const remover = useCarrinhoStore((s) => s.remover);
  const [etapa, setEtapa] = useState<null | "carrinho" | "checkout">(null);
  const [paraComprar, setParaComprar] = useState<ItemParaComprar[]>([]);
  const quantidade = itens.reduce((t, i) => t + i.quantidade, 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setEtapa("carrinho")}
        aria-label={quantidade ? `Carrinho: ${quantidade} ${quantidade === 1 ? "item" : "itens"}` : "Carrinho vazio"}
        className="bt bt-fraco relative px-3!"
      >
        <ShoppingCart size={20} aria-hidden />
        {quantidade > 0 && (
          <span
            aria-hidden
            className="grad-hexa absolute -top-2 -right-2 flex h-[20px] min-w-[18px] items-center justify-center px-1 text-[17px] leading-none text-accent-foreground tabular-nums"
          >
            {quantidade > 99 ? "99+" : quantidade}
          </span>
        )}
      </button>
      {etapa === "carrinho" && usuarioId && (
        <CarrinhoDialog
          itens={itens}
          usuarioId={usuarioId}
          open
          onOpenChange={(o) => !o && setEtapa(null)}
          onFinalizar={(lista) => {
            setParaComprar(lista);
            setEtapa("checkout");
          }}
        />
      )}
      {etapa === "checkout" && (
        <CheckoutDialog
          itens={paraComprar}
          open
          onOpenChange={(o) => !o && setEtapa(null)}
          onVoltar={() => setEtapa("carrinho")}
          onComprou={(ids) => remover(ids)}
          // a mensagem fica no checkout; o "Voltar" leva ao carrinho já relido
          onDesatualizado={() => void mutate(chaveCarrinho(itens.map((i) => i.produtoId)))}
        />
      )}
    </>
  );
}
