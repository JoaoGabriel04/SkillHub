import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// Card de conteúdo das páginas internas: reto, fio de 1px (classe .painel, globals.css)
export function ContentCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("painel", className)} {...props} />;
}
