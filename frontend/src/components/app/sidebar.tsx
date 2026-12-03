"use client";

import type { ComponentType, ReactNode } from "react";
import useSWR from "swr";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGear, faRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { SkillHubLogo } from "@/components/brand/skillhub-logo";
import { TransitionLink, useNavPathname } from "@/components/motion/page-transition";
import { AlternarTema } from "@/components/tema/alternar-tema";
import { useLogout } from "@/hooks/use-logout";
import { getAcessoIndicadores } from "@/lib/indicadores";
import { useAuthStore } from "@/stores/auth-store";
import { NAV_ITENS, rotaAtiva } from "./navegacao";

// No desktop o Início abre a lista (no menu inferior ele fica no meio)
const ITENS = [NAV_ITENS.inicio, NAV_ITENS.servicos, NAV_ITENS.produtos, NAV_ITENS.comunidade, NAV_ITENS.perfil];

// no trilho o atalho de tema não tem ícone: só o nome e o botão
const SemIcone: ComponentType<{ children: ReactNode }> = () => null;

// Trilho lateral (lg+): logo, as páginas como células de um favo na vertical e, embaixo, Configurações, Tema e Sair.
// Substitui o menu inferior; os créditos ficam no topo (AppHeader). Numa tela baixa o trilho rola.
export function Sidebar() {
  const pathname = useNavPathname();
  const ehEmpresa = useAuthStore((s) => s.user?.perfil === "Empresa");
  // Fase 22A: o painel de indicadores só aparece para quem está na lista de acesso do servidor
  const usuarioId = useAuthStore((s) => s.user?.id);
  const { data: veIndicadores } = useSWR(usuarioId ? ["indicadores/acesso", usuarioId] : null, () => getAcessoIndicadores(), { revalidateOnFocus: false });
  const itens = [...ITENS, ...(ehEmpresa ? [NAV_ITENS.empresa] : []), ...(veIndicadores ? [NAV_ITENS.indicadores] : [])];
  const sair = useLogout();
  const naConfig = rotaAtiva(pathname, "/configuracoes");

  return (
    <aside
      aria-label="Barra lateral"
      className="sticky top-0 z-40 hidden h-dvh w-[96px] shrink-0 flex-col items-center self-start overflow-y-auto border-r border-(--linha) bg-(--trilho-fundo) py-4 [scrollbar-width:none] lg:flex"
    >
      <TransitionLink href="/inicio" aria-label="SkillHub, ir para o Início" className="flex shrink-0 drop-shadow-(--glow-logo)">
        <SkillHubLogo size={36} />
      </TransitionLink>

      <nav aria-label="Navegação principal" className="my-auto flex flex-col items-center gap-2.5 py-4">
        {itens.map(({ href, label, icon }) => (
          <TransitionLink
            key={href}
            href={href}
            aria-label={label}
            aria-current={rotaAtiva(pathname, href) ? "page" : undefined}
            className="favo-item w-[88px]"
          >
            <span className="fav">
              <FontAwesomeIcon icon={icon} />
            </span>
            {href === "/empresa" ? "Empresa" : label}
          </TransitionLink>
        ))}
      </nav>

      <div className="flex shrink-0 flex-col items-center gap-3 text-muted-foreground">
        <TransitionLink
          href="/configuracoes"
          aria-label="Configurações"
          aria-current={naConfig ? "page" : undefined}
          className={naConfig ? "text-accent-text drop-shadow-(--glow-active)" : "transition-colors hover:text-foreground"}
        >
          <FontAwesomeIcon icon={faGear} className="text-[21px]" />
        </TransitionLink>
        <AlternarTema Icone={SemIcone} className="flex flex-col items-center gap-1 text-[15px] [&>button]:ml-0" />
        <button type="button" onClick={(e) => sair(e.currentTarget)} className="flex items-center gap-1.5 text-[15px] transition-colors hover:text-foreground">
          <FontAwesomeIcon icon={faRightFromBracket} aria-hidden />
          Sair
        </button>
      </div>
    </aside>
  );
}
