"use client";

import { useState } from "react";
import useSWR from "swr";
import { chaveCatalogo, getCatalogo, type Habilidade } from "@/lib/habilidades";
import type { CategoriaServico } from "@/types/servico";

type Props = {
  rotulo: string;
  categoria?: CategoriaServico | ""; // sem busca digitada, sugere as da categoria
  escolhidas: string[];
  cheio: boolean;
  onEscolher: (h: Habilidade) => void;
};

// Busca no catálogo (por nome ou sinônimo, no servidor) e escolha por toque. Usada no Perfil e no publicar pedido.
export function BuscaHabilidades({ rotulo, categoria, escolhidas, cheio, onEscolher }: Props) {
  const [q, setQ] = useState("");
  const busca = q.trim();
  const { data, error } = useSWR(chaveCatalogo(busca), () => getCatalogo(busca), { keepPreviousData: true });
  const opcoes = (data ?? [])
    .filter((h) => !escolhidas.includes(h.id) && (busca || (categoria && h.categoria === categoria)))
    .slice(0, 40);

  return (
    <div>
      <label className="block">
        <span className="text-[12px] text-muted-foreground">{rotulo}</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          // Enter aqui não pode enviar o formulário de fora
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder="Buscar no catálogo"
          disabled={cheio}
          className="mt-1 w-full border-b border-field bg-transparent pb-2 text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground disabled:opacity-50"
        />
      </label>
      {error ? (
        <p className="mt-2 text-[12px] text-danger">Não foi possível carregar o catálogo.</p>
      ) : cheio ? (
        <p className="mt-2 text-[12px] text-muted-foreground">Limite atingido. Remova uma para escolher outra.</p>
      ) : opcoes.length ? (
        <ul className="mt-2 flex max-h-[104px] flex-wrap gap-2 overflow-y-auto" aria-label="Opções do catálogo">
          {opcoes.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => {
                  onEscolher(h);
                  setQ("");
                }}
                className="rounded-full border border-field px-3 py-1 text-[12px] text-foreground-secondary transition-colors hover:bg-foreground/10 hover:text-foreground"
              >
                {h.nome}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[12px] text-muted-foreground">
          {busca ? "Nada no catálogo com esse nome." : "Digite para buscar."}
        </p>
      )}
    </div>
  );
}
