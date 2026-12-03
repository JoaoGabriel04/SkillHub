"use client";

import useSWR from "swr";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { chaveResumoEmpresa, getResumoEmpresa } from "@/lib/empresa";

export function Resumo() {
  const { data, error } = useSWR(chaveResumoEmpresa, getResumoEmpresa);
  const numeros = [
    { rotulo: "Pedidos abertos", valor: data?.pedidos.abertos },
    { rotulo: "Em andamento", valor: data?.pedidos.emAndamento },
    { rotulo: "Concluídos", valor: data?.pedidos.concluidos },
    { rotulo: "Cancelados", valor: data?.pedidos.cancelados },
    { rotulo: "Contratações", valor: data?.contratacoes },
    { rotulo: "Pago em serviços no mês", valor: data?.mes.pagoEmServicos },
    { rotulo: "Pago em produtos no mês", valor: data?.mes.pagoEmProdutos },
  ];

  return (
    <section aria-label="Resumo" className="mt-6">
      <SectionHeader title="Resumo" />
      {error ? (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          Não foi possível carregar o resumo.
        </p>
      ) : (
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {numeros.map((n) => (
            <div key={n.rotulo}>
              <ContentCard className="flex h-full flex-col-reverse px-3 py-3">
                <dt className="font-secondary text-[11px] text-muted-foreground">{n.rotulo}</dt>
                <dd className="text-[22px] leading-tight text-foreground tabular-nums">{n.valor ?? "–"}</dd>
              </ContentCard>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
