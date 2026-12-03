"use client";

import { useState } from "react";
import { PedidoDetalheDialog } from "@/components/app/pedido-detalhe-dialog";
import { creditos, FotoDoPedido, nomeDoPedido } from "@/components/app/pedido-foto";
import type { PedidoResumo } from "@/types/pedido";

// Card de pedido nas linhas "Suas compras" e "Suas vendas" (Fase 18B): as medidas do ProdutoCard, com a capa do
// primeiro item, "nome (+N)", o total e o status. O clique abre o detalhe do pedido.
export function PedidoCard({ pedido, acimaDaDobra }: { pedido: PedidoResumo; acimaDaDobra?: boolean }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className="produto group flex w-[190px] flex-col text-left sm:w-[220px] lg:w-[240px]">
        <div className="relative h-[135px] w-full overflow-hidden bg-surface-2 sm:h-[150px]">
          <FotoDoPedido src={pedido.capaUrl} alt={pedido.primeiroItem} eager={acimaDaDobra} sizes="(min-width: 1024px) 240px, (min-width: 640px) 210px, 180px" />
        </div>
        <p className="line-clamp-2 px-3 pt-2.5 text-[17px] leading-tight text-foreground">
          {nomeDoPedido(pedido)} - {creditos(pedido.total)}
        </p>
        <span className="px-3 pt-1 pb-2.5 text-[18px] text-muted-foreground transition-colors group-hover:text-foreground">
          <span className="text-accent-text">{pedido.avaliacaoPendente ? "Não avaliado" : pedido.status} · </span>
          Ver detalhes
        </span>
      </button>
      {aberto && <PedidoDetalheDialog pedidoId={pedido.id} resumo={pedido} open onOpenChange={setAberto} />}
    </>
  );
}
