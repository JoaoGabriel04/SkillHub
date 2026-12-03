"use client";

import useSWR from "swr";
import { Avatar } from "@/components/app/avatar";
import { SectionHeader } from "@/components/app/section-header";
import { ContentCard } from "@/components/ui/content-card";
import { api } from "@/lib/api";
import type { AvaliacoesDoUsuario } from "@/types/avaliacao";
import type { User } from "@/types/user";

// As últimas avaliações recebidas (GET /usuarios/:id/avaliacoes). Sem nenhuma, ou se a API falhar, não aparece.
export function AvaliacoesSection({ user }: { user: User }) {
  const { data } = useSWR(["usuarios/avaliacoes", user.id], () =>
    api.get<AvaliacoesDoUsuario>(`/usuarios/${user.id}/avaliacoes`, { params: { limit: 3 } }).then((r) => r.data)
  );
  if (!data?.avaliacoes.length) return null;

  return (
    <section aria-label="Avaliações recebidas">
      <SectionHeader title="Avaliações recebidas" />
      <ContentCard className="mt-3 divide-y divide-(--linha) px-4">
        {data.avaliacoes.slice(0, 3).map((a) => {
          const nome = a.avaliador?.fullName ?? "Usuário removido";
          return (
            <div key={a.id} className="flex items-center gap-3 py-3">
              <Avatar nome={nome} src={a.avaliador?.urlPhoto} size={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] text-foreground">{nome}</p>
                <p className="line-clamp-2 text-[16px] text-foreground-secondary">{a.comentario ?? a.servico?.titulo ?? a.pedido?.rotulo}</p>
              </div>
              <span className="font-jersey-25 text-[30px] text-accent-text">{a.nota},0</span>
            </div>
          );
        })}
      </ContentCard>
    </section>
  );
}
