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
import { chaveRecomendacoes, descartarRecomendacao, getRecomendacoes, MOTIVO, registrarClique, type Recomendacao } from "@/lib/recomendacoes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

function Cartao({ item, onDescartar }: { item: Recomendacao; onDescartar: () => void }) {
  const [modal, setModal] = useState<ModalServico>(null);
  const { servico } = item;

  function abrir() {
    // o registro não atrasa nem impede a abertura
    void registrarClique(item.recomendacaoId).catch(() => {});
    setModal("detalhe");
  }

  return (
    <>
      <ContentCard className="flex w-[302px] flex-col gap-2 px-[11px] pt-[11px] pb-[12px] font-secondary sm:w-[340px] sm:p-4">
        <p className="text-[11px] text-accent-text sm:text-[12px]">{MOTIVO[item.motivo]}</p>
        <div className="flex items-center gap-[10px]">
          <Avatar nome={servico.autor.fullName} src={servico.autor.urlPhoto} size={32} />
          <h3 className="min-w-0 truncate text-[14px] text-foreground sm:text-[16px]">{servico.titulo}</h3>
        </div>
        <p className="line-clamp-2 min-h-[30px] text-[12px] leading-[1.25] text-foreground sm:min-h-[35px] sm:text-[14px]">{servico.descricao}</p>
        <button type="button" onClick={abrir} className={cn(ctaButtonClass, "flex h-[27px] items-center justify-center sm:h-8")}>
          Saiba Mais
        </button>
        <button type="button" onClick={onDescartar} className="self-center text-[12px] text-muted-foreground hover:text-foreground hover:underline">
          Não é para mim
        </button>
      </ContentCard>
      <ServicoModais servico={servico} modal={modal} onModal={setModal} />
    </>
  );
}

// Fase 21B: baseline "v0" do SkillMatch, só para Colaborador. Sem itens (ou se a API falhar), a seção não aparece.
export function ParaVoce() {
  const user = useAuthStore((s) => s.user);
  const colaborador = user?.perfil === "Colaborador";
  const { data, mutate } = useSWR(colaborador ? chaveRecomendacoes(user!.id) : null, getRecomendacoes, { revalidateOnFocus: false });
  if (!colaborador || !data?.length) return null;

  async function descartar(id: string) {
    try {
      await descartarRecomendacao(id);
      await mutate();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Não foi possível remover a recomendação."));
    }
  }

  return (
    <section aria-label="Para você" className="mt-[32px] sm:mt-12 xl:mt-10">
      <h2 className="text-[15px] text-foreground-secondary sm:text-[18px] lg:text-[20px]">Para você</h2>
      <ScrollRow label="Recomendados" className="mt-[20px]">
        {data.map((item) => (
          <Cartao key={item.recomendacaoId} item={item} onDescartar={() => descartar(item.recomendacaoId)} />
        ))}
      </ScrollRow>
    </section>
  );
}
