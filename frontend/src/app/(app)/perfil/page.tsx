"use client";

import useSWR from "swr";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { chaveResumoDoUsuario, formatMedia, getResumoDoUsuario } from "@/lib/avaliacoes";
import { useAuthStore } from "@/stores/auth-store";
import { AvaliacoesSection } from "./avaliacoes-section";
import { CompetenciasSection } from "./competencias-section";
import { CurriculoSection } from "./curriculo-section";
import { EmpresaSection } from "./empresa-section";
import { HabilidadesSection } from "./habilidades-section";
import { ImpactScoreSection } from "./impactscore-section";
import { ProfileHero } from "./profile-hero";

// Fase 17D: "Colaborações" (pedidos concluídos, como autor ou colaborador) e "Avaliações" (a média; sem
// nenhuma, "–") vêm do resumo público. ⚠️ "Experiência" ainda não tem backend: mostra 0.

// designs "Trilho": capa do perfil; à esquerda habilidades, qualidades, currículo e avaliações; à direita a
// reputação (primeiro no HTML e no celular). Cada seção editável abre o seu modal (components/app/perfil/).
export default function PerfilPage() {
  const user = useAuthStore((s) => s.user);
  const resumo = useSWR(user ? chaveResumoDoUsuario(user.id) : null, () => getResumoDoUsuario(user!.id));
  if (!user) return null; // o layout só renderiza a página com usuário carregado

  const estatisticas = [
    { label: "Colaborações", valor: resumo.data ? String(resumo.data.colaboracoes) : "–" },
    { label: "Avaliações", valor: formatMedia(resumo.data?.media ?? null) },
    { label: "Experiência", valor: "0" },
  ];

  return (
    <main className="pb-4">
      <ProfileHero user={user} />

      <div className="mt-6 grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_312px]">
        <div className="flex min-w-0 flex-col gap-7 xl:col-start-2 xl:row-start-1">
          <section>
            <SectionHeader title="Experiências Profissionais" />
            <ContentCard className="mt-3 px-3 py-4">
              <dl className="grid grid-cols-3 text-center">
                {estatisticas.map(({ label, valor }) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-[15px] text-muted-foreground">{label}</dt>
                    <dd className="font-jersey-25 text-[30px] leading-tight text-foreground">{valor}</dd>
                  </div>
                ))}
              </dl>
            </ContentCard>
          </section>
          {user.perfil === "Colaborador" && <ImpactScoreSection user={user} />}
        </div>

        <div className="flex min-w-0 flex-col gap-7 xl:col-start-1 xl:row-start-1">
          {user.perfil === "Empresa" && <EmpresaSection user={user} />}
          {user.perfil === "Colaborador" && (
            <>
              <HabilidadesSection user={user} />
              <CompetenciasSection user={user} />
              <CurriculoSection user={user} />
            </>
          )}
          <AvaliacoesSection user={user} />
        </div>
      </div>
    </main>
  );
}
