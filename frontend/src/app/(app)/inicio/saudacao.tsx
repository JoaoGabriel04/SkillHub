"use client";

import useSWR from "swr";
import { formatCredits } from "@/components/app/credits-chip";
import { PageTitle } from "@/components/app/page-title";
import { CHAVE_MINHAS_CANDIDATURAS, getMinhasCandidaturas } from "@/lib/candidaturas";
import { useRecomendacoes } from "@/lib/criterios";
import { chaveImpactScore, getImpactScore, rotuloImpactScore } from "@/lib/impactscore";
import { CHAVE_MEUS_SERVICOS, getMeusServicos } from "@/lib/servicos";
import { useAuthStore } from "@/stores/auth-store";

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

// Capa do Início: quem entrou e os números dele, todos vindos da API. Colaborador vê candidaturas, convites e
// ImpactScore; Cliente e Empresa veem os próprios pedidos. Número que ainda não chegou não aparece.
export function Saudacao() {
  const user = useAuthStore((s) => s.user);
  const colaborador = user?.perfil === "Colaborador";
  const recomendacoes = useRecomendacoes();
  const candidaturas = useSWR(colaborador ? CHAVE_MINHAS_CANDIDATURAS : null, getMinhasCandidaturas);
  const indice = useSWR(colaborador ? chaveImpactScore(user!.id) : null, () => getImpactScore(user!.id));
  const meus = useSWR(user && !colaborador ? CHAVE_MEUS_SERVICOS : null, getMeusServicos);
  if (!user) return null;

  const pendentes = candidaturas.data?.filter((c) => c.status === "Pendente").length;
  const convites = recomendacoes.data?.convites.length;
  const abertos = meus.data?.filter((s) => s.status === "Aberto").length;
  const andamento = meus.data?.filter((s) => s.status === "Em andamento").length;

  const numeros = [
    { valor: formatCredits(user.credits), rotulo: "créditos" },
    ...(indice.data ? [{ valor: rotuloImpactScore(indice.data), rotulo: "ImpactScore" }] : []),
    ...(pendentes !== undefined ? [{ valor: String(pendentes), rotulo: plural(pendentes, "candidatura pendente", "candidaturas pendentes") }] : []),
    ...(convites !== undefined ? [{ valor: String(convites), rotulo: plural(convites, "convite", "convites") }] : []),
    ...(abertos !== undefined ? [{ valor: String(abertos), rotulo: plural(abertos, "pedido aberto", "pedidos abertos") }] : []),
    ...(andamento !== undefined ? [{ valor: String(andamento), rotulo: "em andamento" }] : []),
  ];

  return (
    <PageTitle
      sub="Seja bem-vindo ao SkillHub."
      extra={
        <dl className="mt-4 flex flex-wrap gap-y-3">
          {numeros.map((n) => (
            <div key={n.rotulo} className="flex flex-col-reverse border-l border-(--linha-forte) px-5 first:border-0 first:pl-0">
              <dt className="text-[15px] text-muted-foreground">{n.rotulo}</dt>
              <dd className="font-jersey-25 text-[32px] leading-none text-foreground">{n.valor}</dd>
            </div>
          ))}
        </dl>
      }
    >
      {`Olá, ${user.fullName.trim().split(/\s+/)[0]}`}
    </PageTitle>
  );
}
