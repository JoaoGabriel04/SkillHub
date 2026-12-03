"use client";

import { useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api";
import { RAMOS } from "@/lib/ramos";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types/user";
import { ProfileDialog } from "./profile-dialog";

type Props = { user: User; open: boolean; onOpenChange: (open: boolean) => void };

const campo = "mt-1 w-full border-b border-field bg-transparent pb-2 text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground";

export function EditEmpresaDialog({ user, open, onOpenChange }: Props) {
  const setUser = useAuthStore((s) => s.setUser);
  const [ramo, setRamo] = useState(user.ramo ?? "");
  const [sobre, setSobre] = useState(user.sobre ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    setSaving(true);
    try {
      const { data } = await api.patch<{ user: User }>("/user", { ramo: ramo || null, sobre: sobre.trim() || null });
      setUser(data.user);
      onOpenChange(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Não foi possível salvar."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfileDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Sobre a empresa"
      description="Os dois campos são opcionais e aparecem no resumo público."
      error={error}
      saving={saving}
      onSubmit={save}
    >
      <label className="block">
        <span className="text-[12px] text-muted-foreground">Ramo</span>
        <select value={ramo} onChange={(e) => setRamo(e.target.value)} className={`${campo} cursor-pointer`}>
          <option value="" className="bg-background">
            Não informar
          </option>
          {RAMOS.map((r) => (
            <option key={r.valor} value={r.valor} className="bg-background">
              {r.rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 block">
        <span className="text-[12px] text-muted-foreground">Apresentação</span>
        <textarea value={sobre} onChange={(e) => setSobre(e.target.value)} rows={4} maxLength={500} className={`${campo} resize-none`} />
        <span className="block text-right text-[11px] text-muted-foreground">{sobre.length}/500</span>
      </label>
    </ProfileDialog>
  );
}
