"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Avatar } from "@/components/app/avatar";
import { ScrollRow } from "@/components/app/scroll-row";
import { ServicoModais, type ModalServico } from "@/components/app/servico-detalhe-dialog";
import { ContentCard } from "@/components/ui/content-card";
import { ctaButtonClass } from "@/components/ui/cta-button";
import { getApiErrorMessage } from "@/lib/api";
import {
  chaveRecomendacoes,
  descartarRecomendacao,
  getRecomendacoes,
  marcarRecomendacaoUtil,
  MOTIVO,
  registrarClique,
} from "@/lib/recomendacoes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { Servico } from "@/types/servico";

type PropsCartao = { selo: string; servico: Servico; onAbrir?: () => void; util?: boolean; onUtil?: () => void; onDescartar?: () => void };

const acaoClass = "text-[12px] text-muted-foreground hover:text-foreground hover:underline disabled:no-underline disabled:opacity-60";

function Cartao({ selo, servico, onAbrir, util, onUtil, onDescartar }: PropsCartao) {
  const [modal, setModal] = useState<ModalServico>(null);

  function abrir() {
    onAbrir?.();
    setModal("detalhe");
  }

  return (
    <>
      <ContentCard className="flex w-[302px] flex-col gap-2 px-[11px] pt-[11px] pb-[12px] font-secondary sm:w-[340px] sm:p-4">
        {/* duas linhas: os motivos da sugestão precisam aparecer inteiros */}
        <p className="line-clamp-2 text-[11px] leading-[1.35] text-accent-text sm:text-[12px]">{selo}</p>
        <div className="flex items-center gap-[10px]">
          <Avatar nome={servico.autor.fullName} src={servico.autor.urlPhoto} size={32} />
          <h3 className="min-w-0 truncate text-[14px] text-foreground sm:text-[16px]">{servico.titulo}</h3>
        </div>
        <p className="line-clamp-2 min-h-[30px] text-[12px] leading-[1.25] text-foreground sm:min-h-[35px] sm:text-[14px]">{servico.descricao}</p>
        <button type="button" onClick={abrir} className={cn(ctaButtonClass, "flex h-[27px] items-center justify-center sm:h-8")}>
          Saiba Mais
        </button>
        {onDescartar && (
          <div className="flex justify-center gap-5">
            <button type="button" onClick={onUtil} disabled={util} className={acaoClass}>
              {util ? "Marcada como útil" : "Foi útil"}
            </button>
            <button type="button" onClick={onDescartar} className={acaoClass}>
              Não é para mim
            </button>
          </div>
        )}
      </ContentCard>
      <ServicoModais servico={servico} modal={modal} onModal={setModal} />
    </>
  );
}

// SkillMatch, lado do talento: os convites de clientes primeiro, depois os pedidos recomendados, cada um com o motivo.
// Só para Colaborador. Sem itens (ou se a API falhar), a seção não aparece.
export function ParaVoce() {
  const user = useAuthStore((s) => s.user);
  const colaborador = user?.perfil === "Colaborador";
  const { data, mutate } = useSWR(colaborador ? chaveRecomendacoes(user!.id) : null, getRecomendacoes, { revalidateOnFocus: false });
  if (!colaborador || !data || (!data.recomendacoes.length && !data.convites.length)) return null;

  async function agir(fazer: () => Promise<unknown>, falha: string) {
    try {
      await fazer();
      await mutate();
    } catch (err) {
      toast.error(getApiErrorMessage(err, falha));
    }
  }
  const convidados = new Set(data.convites.map((c) => c.servico.id));

  return (
    <section aria-label="Para você" className="mt-[32px] sm:mt-12 xl:mt-10">
      <h2 className="text-[15px] text-foreground-secondary sm:text-[18px] lg:text-[20px]">Para você</h2>
      <ScrollRow label="Recomendados" className="mt-[20px]">
        {data.convites.map((c) => (
          <Cartao key={c.sugestaoId} selo={`${c.servico.autor.fullName} convidou você`} servico={c.servico} />
        ))}
        {data.recomendacoes
          .filter((item) => !convidados.has(item.servico.id))
          .map((item) => (
            <Cartao
              key={item.recomendacaoId}
              selo={item.motivos.map((m) => MOTIVO[m] ?? m).slice(0, 2).join(" · ")}
              servico={item.servico}
              // o registro não atrasa nem impede a abertura
              onAbrir={() => void registrarClique(item.recomendacaoId).catch(() => {})}
              util={item.util}
              onUtil={() => agir(() => marcarRecomendacaoUtil(item.recomendacaoId), "Não foi possível registrar.")}
              onDescartar={() => agir(() => descartarRecomendacao(item.recomendacaoId), "Não foi possível remover a recomendação.")}
            />
          ))}
      </ScrollRow>
    </section>
  );
}
