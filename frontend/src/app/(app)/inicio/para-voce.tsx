"use client";

import { toast } from "sonner";
import { SectionHeader } from "@/components/app/section-header";
import { ServicoCard } from "@/components/app/servico-card";
import { getApiErrorMessage } from "@/lib/api";
import { useRecomendacoes } from "@/lib/criterios";
import { descartarRecomendacao, marcarRecomendacaoUtil, registrarClique } from "@/lib/recomendacoes";

const acaoClass = "text-[15px] text-muted-foreground hover:text-foreground hover:underline disabled:no-underline disabled:opacity-60";

// SkillMatch, lado do talento: os convites de clientes primeiro, depois os pedidos recomendados, cada um com o motivo.
// Só para Colaborador. Sem itens (ou se a API falhar), a seção não aparece.
export function ParaVoce() {
  const { data, mutate } = useRecomendacoes();
  if (!data || (!data.recomendacoes.length && !data.convites.length)) return null;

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
    <section aria-label="Para você">
      <SectionHeader title="Para você" />
      <ul className="mt-3 flex flex-col gap-2">
        {data.convites.map((c) => (
          <li key={c.sugestaoId}>
            <ServicoCard servico={c.servico} etiqueta={`${c.servico.autor.fullName} convidou você`} />
          </li>
        ))}
        {data.recomendacoes
          .filter((item) => !convidados.has(item.servico.id))
          .map((item) => (
            <li key={item.recomendacaoId}>
              {/* o registro do clique não atrasa nem impede a abertura */}
              <ServicoCard servico={item.servico} motivos={item.motivos} onAbrir={() => void registrarClique(item.recomendacaoId).catch(() => {})} />
              <div className="flex justify-end gap-5 pt-1">
                <button
                  type="button"
                  onClick={() => agir(() => marcarRecomendacaoUtil(item.recomendacaoId), "Não foi possível registrar.")}
                  disabled={item.util}
                  className={acaoClass}
                >
                  {item.util ? "Marcada como útil" : "Foi útil"}
                </button>
                <button
                  type="button"
                  onClick={() => agir(() => descartarRecomendacao(item.recomendacaoId), "Não foi possível remover a recomendação.")}
                  className={acaoClass}
                >
                  Não é para mim
                </button>
              </div>
            </li>
          ))}
      </ul>
    </section>
  );
}
