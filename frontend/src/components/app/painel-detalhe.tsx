import type { ReactNode } from "react";
import { Colmeia } from "@/components/app/colmeia";

type Props = { title: string; description: string; children: ReactNode; error?: string | null; folha?: boolean };

// A casca do detalhe quando ele fica ao lado da lista (Serviços no desktop). Mesmas props do modal que ele substitui.
export function PainelDetalhe({ title, description, children, error }: Props) {
  return (
    <div aria-label={title} role="region" className="cantos border border-(--linha-forte) bg-surface">
      <div className="relative overflow-hidden px-5 py-4 [background:var(--capa-fundo)]">
        <div className="capa-fundo opacity-50">
          <Colmeia semente={title.length + 40} colunas={14} linhas={6} />
        </div>
        <h2 className="relative max-w-[290px] font-jersey-25 text-[27px] leading-[1.05] text-foreground">{title}</h2>
        <p className="relative mt-1 text-[16px] text-accent-text">{description}</p>
      </div>
      <div className="rolagem-modal max-h-[calc(100dvh-230px)] overflow-y-auto px-5 py-4">
        {children}
        {error && (
          <p role="alert" className="mt-4 text-[16px] text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
