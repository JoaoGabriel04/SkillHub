"use client";

import { useState } from "react";
import { toast } from "sonner";
import { DialogField, ProfileDialog } from "@/components/app/perfil/profile-dialog";
import { getApiErrorMessage } from "@/lib/api";
import { criarPostagem, TAGS_COMUNIDADE, type TagComunidade, type TipoPostagem } from "@/lib/postagens";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

const TIPOS: { valor: TipoPostagem; rotulo: string }[] = [
  { valor: "feed", rotulo: "Feed" },
  { valor: "duvida", rotulo: "Dúvida" },
  { valor: "evento", rotulo: "Evento" },
  { valor: "historia", rotulo: "História" },
];

const chip = (ativo: boolean) =>
  cn("rounded-[6px] border px-3 py-1.5 text-[13px] transition-colors", ativo ? "border-accent-soft-border bg-accent-soft text-accent-text" : "border-foreground/20 text-foreground-secondary hover:text-foreground");

// Fase 19A: os campos mudam com o tipo. As regras de tamanho são conferidas pelo backend, que devolve a mensagem.
export function NovaPostagemDialog({ onClose, onCriada }: { onClose: () => void; onCriada: () => unknown }) {
  const podeEvento = useAuthStore((s) => s.user?.perfil === "Colaborador" || s.user?.perfil === "Empresa");
  const [tipo, setTipo] = useState<TipoPostagem>("feed");
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [data, setData] = useState("");
  const [tags, setTags] = useState<TagComunidade[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function publicar() {
    setErro(null);
    setSalvando(true);
    try {
      await criarPostagem({
        tipo,
        ...(tipo !== "feed" && { titulo }),
        conteudo,
        ...(tipo === "evento" && { dataEvento: data }),
        tags,
      });
      await onCriada();
      toast.success("Postagem publicada");
      onClose();
    } catch (err) {
      const detalhes = (err as { response?: { data?: { details?: { message: string }[] } } }).response?.data?.details;
      setErro(detalhes?.[0]?.message ?? getApiErrorMessage(err, "Não foi possível publicar."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ProfileDialog open onOpenChange={(o) => !o && onClose()} title="Nova postagem" description="Compartilhe com a comunidade." error={erro} saving={salvando} onSubmit={publicar} submitLabel="Publicar">
      <div className="flex flex-col gap-4 font-secondary">
        <div role="group" aria-label="Tipo de postagem" className="flex flex-wrap gap-2">
          {TIPOS.filter((t) => t.valor !== "evento" || podeEvento).map((t) => (
            <button key={t.valor} type="button" aria-pressed={tipo === t.valor} onClick={() => setTipo(t.valor)} className={chip(tipo === t.valor)}>
              {t.rotulo}
            </button>
          ))}
        </div>

        {tipo !== "feed" && <DialogField label="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={tipo === "duvida" ? 120 : 80} />}
        {tipo === "evento" && <DialogField label="Data do evento" type="date" value={data} onChange={(e) => setData(e.target.value)} />}

        <label className="block">
          <span className="text-[12px] text-muted-foreground">{tipo === "duvida" || tipo === "evento" ? "Texto (opcional)" : "Texto"}</span>
          <textarea
            rows={4}
            maxLength={tipo === "feed" || tipo === "historia" ? 1000 : 500}
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            className="mt-1 w-full resize-none border-b border-field bg-transparent pb-2 text-[15px] text-foreground outline-none focus:border-foreground"
          />
        </label>

        <div role="group" aria-label="Tags" className="flex flex-wrap gap-2">
          {TAGS_COMUNIDADE.map((t) => {
            const ativa = tags.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={ativa}
                onClick={() => setTags(ativa ? tags.filter((x) => x !== t) : tags.length < 3 ? [...tags, t] : tags)}
                className={chip(ativa)}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>
    </ProfileDialog>
  );
}
