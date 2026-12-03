"use client";

import { useState } from "react";
import { EditEmpresaDialog } from "@/components/app/perfil/edit-empresa-dialog";
import { TransitionLink } from "@/components/motion/page-transition";
import { ContentCard } from "@/components/ui/content-card";
import { rotuloDoRamo } from "@/lib/ramos";
import type { User } from "@/types/user";
import { SectionTitle } from "./section-title";

// Fase 20A: ramo e apresentação da Empresa, os dois opcionais
export function EmpresaSection({ user }: { user: User }) {
  const [editando, setEditando] = useState(false);
  const ramo = rotuloDoRamo(user.ramo);

  return (
    <section className="mt-[27px]">
      <SectionTitle title="Sobre a empresa" onEdit={() => setEditando(true)} editLabel="Editar dados da empresa" />
      <ContentCard className="mt-[16px] px-[14px] py-4">
        {ramo && <p className="text-[13px] font-semibold text-accent-text">{ramo}</p>}
        <p className="font-secondary text-[14px] break-words whitespace-pre-line text-foreground-secondary">
          {user.sobre ?? "Conte o que a empresa faz. Quem vê o seu pedido sabe com quem vai trabalhar."}
        </p>
      </ContentCard>
      {/* no celular o menu inferior não tem o painel: o caminho é este */}
      <TransitionLink href="/empresa" className="mt-3 inline-block text-[13px] text-accent-text hover:text-foreground">
        Abrir o painel da empresa
      </TransitionLink>
      {editando && <EditEmpresaDialog user={user} open onOpenChange={setEditando} />}
    </section>
  );
}
