"use client";

import { useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { TransitionLink, useNavPathname } from "@/components/motion/page-transition";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { NAV_ITENS, rotaAtiva } from "./navegacao";

// Início no meio, como no designs/New Início.png
const ITENS = [NAV_ITENS.servicos, NAV_ITENS.produtos, NAV_ITENS.inicio, NAV_ITENS.comunidade, NAV_ITENS.perfil];

// Menu inferior (abaixo de lg): barra reta com as mesmas células hexagonais do trilho
export function BottomNav() {
  const pathname = useNavPathname();
  const ref = useRef<HTMLElement>(null);
  const anterior = useRef<string | null>(null); // rota marcada antes (só a troca anima)

  // item novo (já no clique, antes de a rota trocar): o ícone dá um pulo
  useGSAP(
    () => {
      const de = anterior.current;
      anterior.current = pathname;
      // indo para Configurações (fora do menu) nenhum item fica ativo, e o GSAP avisaria "target not found"
      const icone = ref.current?.querySelector("[aria-current=page] svg");
      if (de === null || de === pathname || !icone || prefersReducedMotion()) return;
      gsap.fromTo(icone, { scale: 0.6, y: 4 }, { scale: 1, y: 0, duration: 0.5, ease: "back.out(3)" });
    },
    { scope: ref, dependencies: [pathname] }
  );

  return (
    <nav
      ref={ref}
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 flex items-end justify-around border-t border-(--linha-forte) bg-surface px-1 pt-2 pb-[max(6px,env(safe-area-inset-bottom))] lg:hidden"
    >
      {ITENS.map(({ href, label, icon }) => (
        <TransitionLink key={href} href={href} aria-current={rotaAtiva(pathname, href) ? "page" : undefined} className="favo-item min-w-[62px] text-[15px]!">
          <span className="fav h-[38px]! w-[33px]! text-[15px]!">
            <FontAwesomeIcon icon={icon} />
          </span>
          {label}
        </TransitionLink>
      ))}
    </nav>
  );
}
