"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AppHeader } from "@/components/app/app-header";
import { BottomNav } from "@/components/app/bottom-nav";
import { PageContainer } from "@/components/app/page-container";
import { Sidebar } from "@/components/app/sidebar";
import { SkillHubLogo } from "@/components/brand/skillhub-logo";
import { chavePreferencias, getPreferencias } from "@/lib/preferencias";
import { useAuthStore } from "@/stores/auth-store";

// Área logada: exige sessão e perfil completo.
// Fundo: a imagem das telas de entrada, apagada (.ambiente, globals.css).
export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, user } = useAuthStore();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (user && !user.profileComplete) router.replace("/cadastro?completar=1");
  }, [status, user, router]);

  const logado = status === "authenticated" && !!user?.profileComplete;

  // Questionário inicial: quem ainda não respondeu (nem pulou) vai para ele antes de usar o app. A consulta é por conta
  // e se repete a cada carregamento do site. Se ela falhar, a pessoa entra normalmente: o questionário não pode travar o app.
  const { data: preferencias, error: erroPreferencias } = useSWR(logado ? chavePreferencias(user!.id) : null, getPreferencias, { revalidateOnFocus: false });
  useEffect(() => {
    if (logado && preferencias && !preferencias.respondido) router.replace("/questionario");
  }, [logado, preferencias, router]);

  const ready = logado && (preferencias?.respondido === true || !!erroPreferencias);

  return (
    <div data-interno className="flex min-h-dvh flex-1 flex-col">
      <div aria-hidden className="ambiente" />
      {ready ? (
        <>
          {/* lg+: trilho à esquerda e a coluna da página ao lado */}
          <div className="flex flex-1 flex-col lg:flex-row">
            <Sidebar />
            {/* lg:min-w-0: sem isso a coluna cresce até a largura dos carrosséis e a página rola de lado */}
            <div className="flex flex-1 flex-col lg:min-w-0">
              <AppHeader />
              {/* data-page-exit: afunda/desfoca quando a transição de página cobre a tela; trilho e topo ficam parados.
                  pb: espaço para o menu inferior fixo não cobrir o fim do conteúdo (no desktop não há menu inferior) */}
              <div data-page-exit className="flex flex-1 flex-col lg:overflow-x-clip">
                <PageContainer className="flex-1 pb-[96px] lg:pb-10">{children}</PageContainer>
              </div>
            </div>
          </div>
          <BottomNav />
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <SkillHubLogo size={48} className="animate-pulse" />
        </div>
      )}
    </div>
  );
}
