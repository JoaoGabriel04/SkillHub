"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Avatar } from "@/components/app/avatar";
import { CtaButton } from "@/components/ui/cta-button";
import { getApiErrorMessage } from "@/lib/api";
import { rotuloImpactScore } from "@/lib/impactscore";
import { chaveSugestoes, getSugestoes, marcarSugestao, MOTIVO_DO_TALENTO } from "@/lib/recomendacoes";

const acaoClass = "text-[12px] text-muted-foreground hover:text-foreground hover:underline disabled:no-underline disabled:opacity-60";

// SkillMatch, lado do cliente: só carrega quando o autor pede, para "mostrada" significar que ele pediu para ver
export function TalentosSugeridos({ servicoId }: { servicoId: string }) {
  const [aberto, setAberto] = useState(false);
  const { data, error, mutate } = useSWR(aberto ? chaveSugestoes(servicoId) : null, () => getSugestoes(servicoId), { revalidateOnFocus: false });

  async function agir(id: string, acao: "convidar" | "dispensar" | "util") {
    try {
      await marcarSugestao(id, acao);
      await mutate();
      if (acao === "convidar") toast.success("Convite enviado", { description: "O talento vê o pedido na página inicial dele." });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Não foi possível registrar."));
    }
  }

  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className="text-[13px] text-accent-text hover:underline">
        Ver talentos que podem atender
      </button>
    );
  if (error) return <p className="text-[13px] text-muted-foreground">Não foi possível carregar as sugestões.</p>;
  if (!data) return <p className="text-[13px] text-muted-foreground">Carregando…</p>;
  if (!data.length) return <p className="text-[13px] text-muted-foreground">Ainda não há talentos compatíveis com este pedido.</p>;

  return (
    <ul className="flex max-h-[260px] flex-col gap-3 overflow-y-auto pr-1">
      {data.map(({ sugestaoId, talento, motivos, convidado, util, impactScore }) => (
        <li key={sugestaoId} className="rounded-[10px] bg-foreground/[0.05] px-3 py-2.5 font-secondary">
          <div className="flex items-center gap-2">
            <Avatar nome={talento.fullName} src={talento.urlPhoto} size={26} />
            <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">
              {talento.fullName}
              {talento.cidade && <span className="text-muted-foreground"> · {talento.cidade}</span>}
            </span>
            <CtaButton type="button" onClick={() => agir(sugestaoId, "convidar")} disabled={convidado} className="h-7 shrink-0 px-3">
              {convidado ? "Convidado" : "Convidar"}
            </CtaButton>
          </div>
          {talento.habilidades.length > 0 && <p className="mt-1.5 text-[12px] text-foreground-secondary">{talento.habilidades.join(", ")}</p>}
          <p className="mt-1 text-[12px] text-muted-foreground">
            {impactScore === null ? "Novo talento" : `ImpactScore ${rotuloImpactScore({ nota: impactScore })}`}
          </p>
          <p className="mt-1 text-[12px] text-accent-text">{motivos.map((m) => MOTIVO_DO_TALENTO[m] ?? m).join(" · ")}</p>
          <div className="mt-1.5 flex gap-5">
            <button type="button" onClick={() => agir(sugestaoId, "util")} disabled={util} className={acaoClass}>
              {util ? "Marcada como útil" : "Foi útil"}
            </button>
            <button type="button" onClick={() => agir(sugestaoId, "dispensar")} className={acaoClass}>
              Dispensar
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
