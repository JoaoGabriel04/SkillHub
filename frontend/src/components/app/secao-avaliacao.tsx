"use client";

import { useState, type ReactNode } from "react";
import useSWR, { mutate } from "swr";
import { toast } from "sonner";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleNotch } from "@fortawesome/free-solid-svg-icons";
import { Estrelas, SeletorEstrelas } from "@/components/app/estrelas";
import { CtaButton } from "@/components/ui/cta-button";
import { getApiErrorMessage } from "@/lib/api";
import {
  avaliar,
  avaliarPedido,
  chaveAvaliacoesDoPedido,
  chaveAvaliacoesDoServico,
  getAvaliacoesDoPedido,
  getAvaliacoesDoServico,
} from "@/lib/avaliacoes";
import type { Avaliacao } from "@/types/avaliacao";
import type { AutorResumo } from "@/types/servico";

// Avaliação entre as partes de uma origem concluída (Fase 17D, serviço; Fase 18C, serviço e pedido de produto).
// Cada parte avalia a outra uma vez e vê a avaliação que recebeu. A nota tem duas dimensões (Fase 18C): a técnica só
// existe quando se avalia quem prestou o serviço ou vendeu o produto; a comportamental vale sempre.

type Origem = "servico" | "pedido";

type Props = {
  origem: Origem;
  id: string;
  usuarioId: string;
  // null: a outra parte excluiu a conta (não há quem avaliar)
  outro: AutorResumo | null;
  // true quando quem abre é o contratante (autor do pedido ou comprador) e avalia o talento (colaborador ou vendedor)
  avaliaOTalento: boolean;
  // revalida a lista da página que abriu (cards "Não avaliado")
  aoAvaliar: () => unknown;
};

const TEXTO = {
  servico: {
    semOutro: "O colaborador excluiu a conta.",
    pergunta: (nome: string) => `Como foi trabalhar com ${nome}?`,
    placeholder: "Conte como foi o serviço",
    tecnica: "Qualidade do serviço entregue",
  },
  pedido: {
    semOutro: "A outra parte excluiu a conta.",
    pergunta: (nome: string) => `Como foi a negociação com ${nome}?`,
    placeholder: "Conte como foi o pedido",
    tecnica: "Produto como foi anunciado",
  },
} as const;
const COMPORTAMENTAL = "Comunicação, prazo e respeito";

const campoClass =
  "mt-1 w-full border-b border-field bg-transparent pb-2 text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground";

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-5 border-t border-foreground/10 pt-4">
      <h3 className="text-[14px] font-semibold text-foreground">{titulo}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function AvaliacaoFeita({ titulo, avaliacao, tecnica }: { titulo: string; avaliacao: Avaliacao; tecnica: string }) {
  const dimensoes = [
    avaliacao.notaTecnica !== null && { rotulo: tecnica, nota: avaliacao.notaTecnica },
    avaliacao.notaComportamental !== null && { rotulo: COMPORTAMENTAL, nota: avaliacao.notaComportamental },
  ].filter((d): d is { rotulo: string; nota: number } => !!d);
  return (
    <div className="font-secondary">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] text-muted-foreground">{titulo}</span>
        <Estrelas nota={avaliacao.nota} />
      </div>
      {dimensoes.length > 0 && (
        <dl className="mt-1.5 flex flex-col gap-1">
          {dimensoes.map((d) => (
            <div key={d.rotulo} className="flex items-center justify-between gap-3">
              <dt className="text-[12px] text-muted-foreground">{d.rotulo}</dt>
              <dd>
                <Estrelas nota={d.nota} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {avaliacao.comentario && (
        <p className="mt-1.5 text-[13px] leading-relaxed whitespace-pre-line text-foreground-secondary">{avaliacao.comentario}</p>
      )}
    </div>
  );
}

export function SecaoAvaliacao({ origem, id, usuarioId, outro, avaliaOTalento, aoAvaliar }: Props) {
  const chave = origem === "servico" ? chaveAvaliacoesDoServico(id) : chaveAvaliacoesDoPedido(id);
  const { data: avaliacoes } = useSWR(chave, () => (origem === "servico" ? getAvaliacoesDoServico(id) : getAvaliacoesDoPedido(id)));
  const [notaTecnica, setNotaTecnica] = useState(0);
  const [notaComportamental, setNotaComportamental] = useState(0);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const texto = TEXTO[origem];

  const minha = avaliacoes?.find((a) => a.avaliador?.id === usuarioId);
  const recebida = avaliacoes?.find((a) => a.avaliado.id === usuarioId);
  const pronta = notaComportamental > 0 && (!avaliaOTalento || notaTecnica > 0);

  async function enviar() {
    setErro(null);
    setEnviando(true);
    try {
      const dados = { notaTecnica: avaliaOTalento ? notaTecnica : null, notaComportamental, comentario: comentario.trim() || null };
      await (origem === "servico" ? avaliar(id, dados) : avaliarPedido(id, dados));
      // a seção e os cards ("Não avaliado" vira "Concluído")
      await Promise.all([mutate(chave), aoAvaliar()]);
      toast.success("Avaliação enviada");
    } catch (err) {
      setErro(getApiErrorMessage(err, "Não foi possível enviar a avaliação."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Secao titulo="Avaliação">
      {!avaliacoes ? (
        <p className="text-[13px] text-muted-foreground">Carregando…</p>
      ) : (
        <div className="flex flex-col gap-4">
          {minha ? (
            <AvaliacaoFeita titulo="Sua avaliação" avaliacao={minha} tecnica={texto.tecnica} />
          ) : !outro ? (
            <p className="font-secondary text-[13px] text-muted-foreground">{texto.semOutro}</p>
          ) : (
            // div, não <form>: o ProfileDialog já envolve o conteúdo num <form>
            <div className="flex flex-col gap-3 font-secondary">
              <p className="text-[13px] text-foreground-secondary">{texto.pergunta(outro.fullName)}</p>
              {avaliaOTalento && (
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] text-muted-foreground">{texto.tecnica}</span>
                  <SeletorEstrelas value={notaTecnica} onChange={setNotaTecnica} rotulo={`Nota técnica para ${outro.fullName}`} />
                </div>
              )}
              <div className="flex flex-col gap-1">
                <span className="text-[12px] text-muted-foreground">{COMPORTAMENTAL}</span>
                <SeletorEstrelas value={notaComportamental} onChange={setNotaComportamental} rotulo={`Nota comportamental para ${outro.fullName}`} />
              </div>
              <label className="block">
                <span className="text-[12px] text-muted-foreground">Comentário (opcional)</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder={texto.placeholder}
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  className={`${campoClass} resize-none`}
                />
              </label>
              {erro && (
                <p role="alert" className="text-[12px] text-danger">
                  {erro}
                </p>
              )}
              <div className="flex justify-end">
                <CtaButton onClick={enviar} disabled={!pronta || enviando} className="flex h-9 items-center gap-1.5 px-4">
                  {enviando && <FontAwesomeIcon icon={faCircleNotch} spin />}
                  Enviar avaliação
                </CtaButton>
              </div>
            </div>
          )}
          {recebida && (
            <AvaliacaoFeita titulo={`Avaliação de ${recebida.avaliador?.fullName ?? "Usuário removido"}`} avaliacao={recebida} tecnica={texto.tecnica} />
          )}
        </div>
      )}
    </Secao>
  );
}
