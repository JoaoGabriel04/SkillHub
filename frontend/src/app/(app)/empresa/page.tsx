"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageTitle } from "@/components/app/page-title";
import { useAuthStore } from "@/stores/auth-store";
import { Pipeline } from "./pipeline";
import { Resumo } from "./resumo";
import { Talentos } from "./talentos";

// Fase 20B: o painel da empresa. A API recusa os outros perfis; a tela os devolve ao Início.
export default function EmpresaPage() {
  const router = useRouter();
  const perfil = useAuthStore((s) => s.user?.perfil);

  useEffect(() => {
    if (perfil && perfil !== "Empresa") router.replace("/inicio");
  }, [perfil, router]);

  if (perfil !== "Empresa") return null;

  return (
    <main className="pb-4">
      <PageTitle>Painel da empresa</PageTitle>
      <Resumo />
      <Pipeline />
      <Talentos />
    </main>
  );
}
