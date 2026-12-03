"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { BuscaHabilidades } from "@/components/app/busca-habilidades";
import { Celulas } from "@/components/app/celulas";
import { ProfileDialog } from "@/components/app/perfil/profile-dialog";
import { ContentCard } from "@/components/ui/content-card";
import { getApiErrorMessage } from "@/lib/api";
import {
  chaveMinhasHabilidades,
  getMinhasHabilidades,
  MAXIMO_NO_PERFIL,
  NIVEIS,
  rotuloNivel,
  salvarMinhasHabilidades,
  type MinhaHabilidade,
} from "@/lib/habilidades";
import type { User } from "@/types/user";
import { SectionTitle } from "./section-title";

type Linha = { id: string; nome: string; nivel: number; anos: string };

function EditarHabilidadesDialog({ atuais, onFechar, onSalvo }: { atuais: MinhaHabilidade[]; onFechar: () => void; onSalvo: (h: MinhaHabilidade[]) => void }) {
  const [linhas, setLinhas] = useState<Linha[]>(atuais.map((h) => ({ id: h.id, nome: h.nome, nivel: h.nivel, anos: h.anos?.toString() ?? "" })));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const mudar = (id: string, dados: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.id === id ? { ...x, ...dados } : x)));

  async function salvar() {
    if (linhas.some((l) => !l.nivel)) return setError("Informe o nível de cada habilidade.");
    if (linhas.some((l) => l.anos && !/^\d{1,2}$/.test(l.anos))) return setError("Anos de experiência: use um número inteiro.");
    setError(null);
    setSaving(true);
    try {
      onSalvo(await salvarMinhasHabilidades(linhas.map((l) => ({ habilidadeId: l.id, nivel: l.nivel, anos: l.anos ? Number(l.anos) : null }))));
      toast.success("Habilidades salvas");
      onFechar();
    } catch (err) {
      setError(getApiErrorMessage(err, "Não foi possível salvar as habilidades."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfileDialog
      open
      onOpenChange={(o) => !o && !saving && onFechar()}
      title="Habilidades"
      description="Escolha no catálogo e informe o seu nível. É o que o SkillMatch compara com os pedidos."
      error={error}
      saving={saving}
      onSubmit={salvar}
      submitLabel="Salvar"
    >
      <BuscaHabilidades
        rotulo="Adicionar habilidade"
        escolhidas={linhas.map((l) => l.id)}
        cheio={linhas.length >= MAXIMO_NO_PERFIL}
        onEscolher={(h) => setLinhas((l) => [...l, { id: h.id, nome: h.nome, nivel: 0, anos: "" }])}
      />
      <ul className="mt-4 flex max-h-[260px] flex-col gap-3 overflow-y-auto pr-1">
        {linhas.map((l) => (
          <li key={l.id} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[16px] text-foreground">{l.nome}</span>
            <select
              aria-label={`Nível em ${l.nome}`}
              value={l.nivel || ""}
              onChange={(e) => mudar(l.id, { nivel: Number(e.target.value) })}
              className="cursor-pointer border-b border-field bg-transparent pb-1 text-[16px] text-foreground outline-none focus:border-foreground"
            >
              <option value="" disabled className="bg-background">
                Nível
              </option>
              {NIVEIS.map((rotulo, i) => (
                <option key={rotulo} value={i + 1} className="bg-background">
                  {rotulo}
                </option>
              ))}
            </select>
            <input
              aria-label={`Anos de experiência em ${l.nome}`}
              inputMode="numeric"
              placeholder="anos"
              maxLength={2}
              value={l.anos}
              onChange={(e) => mudar(l.id, { anos: e.target.value })}
              className="w-12 border-b border-field bg-transparent pb-1 text-center text-[16px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground"
            />
            <button
              type="button"
              aria-label={`Remover ${l.nome}`}
              onClick={() => setLinhas((atual) => atual.filter((x) => x.id !== l.id))}
              className="px-1 text-muted-foreground hover:text-foreground"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </li>
        ))}
      </ul>
    </ProfileDialog>
  );
}

// Habilidades do catálogo, com proficiência (Fase 21A). As "Qualidades" de texto livre continuam ao lado.
export function HabilidadesSection({ user }: { user: User }) {
  const { data, error, mutate } = useSWR(chaveMinhasHabilidades(user.id), getMinhasHabilidades);
  const [editando, setEditando] = useState(false);

  return (
    <section>
      <SectionTitle title="Habilidades" onEdit={data ? () => setEditando(true) : undefined} editLabel="Editar habilidades" />
      {error ? (
        <p className="mt-3 text-[16px] text-muted-foreground">Não foi possível carregar as habilidades.</p>
      ) : data && data.length === 0 ? (
        <button type="button" onClick={() => setEditando(true)} className="group mt-[16px] w-full text-left">
          <ContentCard className="flex h-[45px] items-center gap-4 px-[14px] transition-colors group-hover:bg-foreground/[0.04]">
            <FontAwesomeIcon icon={faPlus} className="w-[22px] text-[18px] text-foreground" />
            <span className="text-[16px] text-foreground">Adicionar habilidades</span>
          </ContentCard>
        </button>
      ) : (
        <ul className="painel mt-3 divide-y divide-(--linha) px-4">
          {data?.map((h) => (
            <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto_96px] items-center gap-3.5 py-2.5">
              <span className="truncate text-[17px] text-foreground">{h.nome}</span>
              <Celulas acesas={h.nivel} total={NIVEIS.length} rotulo={`nível ${h.nivel} de ${NIVEIS.length}`} />
              <span className="text-right text-[18px] text-muted-foreground">{rotuloNivel(h.nivel)}</span>
            </li>
          ))}
        </ul>
      )}
      {editando && data && <EditarHabilidadesDialog atuais={data} onFechar={() => setEditando(false)} onSalvo={(h) => mutate(h, false)} />}
    </section>
  );
}
