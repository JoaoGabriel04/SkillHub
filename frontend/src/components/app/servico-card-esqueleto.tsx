import { cn } from "@/lib/utils";

// Estado "carregando" das listas de serviço: o contorno da linha com blocos no lugar do texto
export function ServicoCardEsqueleto({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("painel flex h-[82px] w-full animate-pulse items-center gap-4 px-4", className)}>
      <span className="hexa h-11 w-[38px] shrink-0 bg-foreground/10" />
      <span className="flex flex-1 flex-col gap-2">
        <span className="h-3 w-1/2 bg-foreground/10" />
        <span className="h-2.5 w-3/4 bg-foreground/10" />
      </span>
      <span className="h-8 w-14 bg-foreground/10" />
    </div>
  );
}
