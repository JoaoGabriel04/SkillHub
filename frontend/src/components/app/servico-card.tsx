"use client";

import { useState, type CSSProperties } from "react";
import { Avatar } from "@/components/app/avatar";
import { Celulas } from "@/components/app/celulas";
import { ServicoModais, type ModalServico } from "@/components/app/servico-detalhe-dialog";
import { CORES_CATEGORIA } from "@/lib/brand";
import { atendidos, textoDosMotivos } from "@/lib/criterios";
import { cn } from "@/lib/utils";
import type { Servico } from "@/types/servico";

// O que aparece destacado na linha: a etiqueta do pai ("Suas candidaturas"), as candidaturas pendentes
// ("Seus pedidos"), "Não avaliado" num concluído que você ainda não avaliou (Fase 17D), o status quando o
// pedido não está aberto, ou a distância (null até existir localização: some).
function etiquetaDoCard(servico: Servico, etiqueta?: string) {
  if (etiqueta) return etiqueta;
  const pendentes = servico.candidaturasPendentes ?? 0;
  if (servico.status === "Aberto" && pendentes > 0) return pendentes === 1 ? "1 candidatura" : `${pendentes} candidaturas`;
  if (servico.avaliacaoPendente) return "Não avaliado";
  if (servico.status !== "Aberto") return servico.status;
  return servico.distanciaKm === null ? null : `à ${servico.distanciaKm} km`;
}

const prazoCurto = (iso: string | null) => (iso ? `até ${new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}` : "sem prazo");

type Props = {
  servico: Servico;
  className?: string;
  etiqueta?: string;
  motivos?: string[]; // quando o SkillMatch recomendou este pedido
  selecionado?: boolean;
  onSelecionar?: () => void; // no desktop a linha preenche o painel ao lado; sem isso, abre o detalhe
  onAbrir?: () => void;
};

// Linha de pedido de serviço: cor da categoria, autor, título, resumo, compatibilidade, créditos e prazo.
// A linha inteira é clicável (o botão "Saiba Mais" cobre tudo); o título fica solto para os leitores de tela.
export function ServicoCard({ servico, className, etiqueta, motivos, selecionado, onSelecionar, onAbrir }: Props) {
  const [modal, setModal] = useState<ModalServico>(null);
  const destaque = etiquetaDoCard(servico, etiqueta);
  const criterios = motivos ? atendidos(motivos) : null;
  return (
    <>
      <div
        data-selecionada={selecionado ? "" : undefined}
        style={{ "--cat": CORES_CATEGORIA[servico.categoria] } as CSSProperties}
        className={cn("linha grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 py-3 pr-4 pl-[18px]", className)}
      >
        <Avatar nome={servico.autor.fullName} src={servico.autor.urlPhoto} size={38} className="row-span-3" />
        <h3 className="min-w-0 truncate text-[19px] leading-tight text-foreground">{servico.titulo}</h3>
        <span className="row-span-3 text-right">
          <span className="block font-jersey-25 text-[26px] leading-none text-foreground">{servico.remuneracao ?? "—"}</span>
          <span className="block text-[14px] text-muted-foreground">{servico.remuneracao === null ? "a combinar" : "créditos"}</span>
          <span className="block text-[14px] text-muted-foreground">{prazoCurto(servico.prazo)}</span>
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 text-[15px] text-muted-foreground">
          <span className="text-[color-mix(in_srgb,var(--cat)_50%,var(--foreground))] dark:text-(--cat)">{servico.categoria}</span>
          <span className="truncate">{servico.autor.fullName}</span>
          {destaque && <span className="text-accent-text">{destaque}</span>}
        </span>
        {criterios ? (
          <span className="flex flex-wrap items-center gap-x-2 text-[14px] text-muted-foreground">
            <Celulas acesas={criterios.filter(Boolean).length} total={4} rotulo={`${criterios.filter(Boolean).length} de 4 critérios`} />
            <span className="text-accent-text">{textoDosMotivos(motivos!)}</span>
          </span>
        ) : (
          <span className="line-clamp-1 text-[15px] text-foreground-secondary">{servico.descricao}</span>
        )}
        <button
          type="button"
          aria-label={`Saiba Mais: ${servico.titulo}`}
          aria-pressed={onSelecionar ? !!selecionado : undefined}
          onClick={() => {
            onAbrir?.();
            if (onSelecionar) onSelecionar();
            else setModal("detalhe");
          }}
          className="absolute inset-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      </div>
      <ServicoModais servico={servico} modal={modal} onModal={setModal} />
    </>
  );
}
