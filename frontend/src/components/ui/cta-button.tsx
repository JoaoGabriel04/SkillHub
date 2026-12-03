import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// Visual do botão, exportado para links com cara de botão. É o Button1 das telas de entrada (classe .bt, globals.css).
export const ctaButtonClass = "bt";

export function CtaButton({ className, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={cn(ctaButtonClass, className)} {...props} />;
}
