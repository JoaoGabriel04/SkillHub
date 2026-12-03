import type { ReactNode } from "react";
import { Colmeia } from "@/components/app/colmeia";
import { cn } from "@/lib/utils";

// Capa das páginas do menu: colmeia animada, cantos em ciano e o título em Jersey com o degradê da marca.
// data-scramble: o título se decodifica na transição suave entre páginas (page-transition.tsx)
type Props = { children: string; sub?: string; extra?: ReactNode; className?: string };

export function PageTitle({ children, sub, extra, className }: Props) {
  // a semente vem do nome: cada página tem o próprio desenho, sempre igual
  const semente = [...children].reduce((n, c) => n + c.charCodeAt(0), 0);
  return (
    <div className={cn("capa cantos mt-4 sm:mt-6", className)}>
      <div className="capa-fundo">
        <Colmeia semente={semente} />
      </div>
      <div className="relative px-5 py-5 sm:px-7">
        <h1 data-scramble className="titulo-capa">
          {children}
        </h1>
        {sub && <p className="mt-1.5 text-[17px] text-foreground-secondary">{sub}</p>}
        {extra}
      </div>
    </div>
  );
}
