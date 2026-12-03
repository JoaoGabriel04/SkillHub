import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Título de seção: hexágono, nome, fio e, quando há mais, "Ver tudo". `acao` troca o "Ver tudo" por outro controle.
export function SectionHeader({ title, onMore, acao, className }: { title: string; onMore?: () => void; acao?: ReactNode; className?: string }) {
  return (
    <div className={cn("sec", className)}>
      <span aria-hidden className="sec-marca" />
      <h2>{title}</h2>
      <span aria-hidden className="sec-fio" />
      {acao}
      {onMore && (
        <button type="button" onClick={onMore} aria-label={`Ver tudo em ${title}`} className="text-[17px] text-muted-foreground transition-colors hover:text-accent-text">
          Ver tudo
        </button>
      )}
    </div>
  );
}
