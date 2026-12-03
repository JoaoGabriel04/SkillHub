import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type GlassCardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: "light" | "dark"; // light = caixas sobre a página, dark = menus que flutuam
};

export function GlassCard({ variant = "light", className, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        variant === "light" && "painel",
        variant === "dark" && "border border-(--linha-forte) bg-popover shadow-(--shadow-popover)",
        className
      )}
      {...props}
    />
  );
}
