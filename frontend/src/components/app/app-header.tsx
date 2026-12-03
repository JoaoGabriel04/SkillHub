"use client";

import { useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGear, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { Avatar } from "@/components/app/avatar";
import { SkillHubLogo } from "@/components/brand/skillhub-logo";
import { TransitionLink, useNavPathname } from "@/components/motion/page-transition";
import { emBreve } from "@/lib/em-breve";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useBuscaStore } from "@/stores/busca-store";
import { CreditsChip } from "./credits-chip";
import { NAV_ITENS, rotaAtiva } from "./navegacao";

// Onde há busca, e o que o campo procura em cada lugar. No Início ainda não existe busca geral (avisa "em breve").
const BUSCAS: Record<string, { rotulo: string; exemplo: string }> = {
  "/inicio": { rotulo: "Buscar no SkillHub", exemplo: "Buscar no SkillHub" },
  "/servicos": { rotulo: "Buscar serviços", exemplo: "ex: Aulas de Matemática" },
  "/produtos": { rotulo: "Buscar produtos", exemplo: "ex: Livro de Programação" },
  "/comunidade": { rotulo: "Buscar na comunidade", exemplo: "ex: Eventos" },
};

const NOMES: [string, string][] = [
  ...Object.values(NAV_ITENS).map((i): [string, string] => [i.href, i.label]),
  ["/configuracoes", "Configurações"],
];

// Topo de todas as páginas internas: onde você está, a busca, os créditos e a sua foto.
// No celular entram também o logo e a engrenagem (no desktop os dois moram no trilho).
export function AppHeader() {
  const pathname = useNavPathname();
  const user = useAuthStore((s) => s.user);
  const { termo, rota, definir } = useBuscaStore();
  const nome = NOMES.find(([href]) => rotaAtiva(pathname, href))?.[1] ?? "SkillHub";
  const busca = BUSCAS[pathname];
  const naConfig = pathname === "/configuracoes";

  // saiu da página: o que estava digitado não volta quando você voltar
  useEffect(() => definir(pathname, ""), [pathname, definir]);

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-(--linha) bg-(--faixa-fundo) px-[23px] py-2.5 backdrop-blur-[6px] sm:px-8 lg:gap-x-6 lg:px-[30px]">
      <div className="mr-auto flex items-center gap-3">
        <span className="lg:hidden">
          <SkillHubLogo size={30} />
        </span>
        <span className="font-jersey-25 text-[23px] leading-none text-foreground">{nome}</span>
      </div>

      {busca && (
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (pathname === "/inicio") emBreve("A busca global");
          }}
          className="busca order-last w-full sm:order-none sm:w-[min(380px,34vw)]"
        >
          <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden className="text-[15px]" />
          <input
            type="search"
            aria-label={busca.rotulo}
            placeholder={busca.exemplo}
            value={rota === pathname ? termo : ""}
            onChange={(e) => definir(pathname, e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[18px] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
        </form>
      )}

      <CreditsChip credits={user?.credits ?? 0} />

      <TransitionLink
        href="/configuracoes"
        aria-label="Configurações"
        aria-current={naConfig ? "page" : undefined}
        className={cn("flex transition-transform hover:rotate-45 lg:hidden", naConfig ? "text-accent-text" : "text-foreground")}
      >
        <FontAwesomeIcon icon={faGear} className="text-[21px]" />
      </TransitionLink>

      {user && (
        <TransitionLink href="/perfil" aria-label="Abrir o seu perfil" className="hidden lg:flex">
          <Avatar nome={user.fullName} src={user.urlPhoto} size={34} />
        </TransitionLink>
      )}
    </header>
  );
}
