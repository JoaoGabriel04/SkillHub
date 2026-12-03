import { cn } from "@/lib/utils";

// Estado "carregando" das listas de produto, nas medidas do ProdutoCard
export function ProdutoCardEsqueleto({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("painel flex w-[190px] animate-pulse flex-col sm:w-[220px] lg:w-[240px]", className)}>
      <span className="h-[135px] w-full bg-foreground/10 sm:h-[150px]" />
      <span className="m-3 mb-1.5 h-3 w-3/4 bg-foreground/10" />
      <span className="mx-3 mb-3 h-2.5 w-1/3 bg-foreground/10" />
    </div>
  );
}
