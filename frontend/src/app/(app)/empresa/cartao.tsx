import type { ReactNode } from "react";
import { Avatar } from "@/components/app/avatar";
import { formatMedia } from "@/lib/avaliacoes";
import type { CartaoTalento } from "@/lib/empresa";

// Cartão do talento no painel: só o que é público
export function Cartao({ talento, children }: { talento: CartaoTalento; children?: ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Avatar nome={talento.fullName} src={talento.urlPhoto} size={44} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-foreground">{talento.fullName}</p>
          <p className="truncate font-secondary text-[12px] text-muted-foreground">
            {[talento.cidade, talento.qualidades.join(", ")].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      <p className="mt-2 font-secondary text-[12px] text-foreground-secondary">
        {talento.novo ? <span className="text-accent-text">Novo talento</span> : `Média ${formatMedia(talento.media)}`}
        {` · ${talento.avaliacoes} avaliações · ${talento.concluidos} pedidos concluídos`}
      </p>
      {children}
    </div>
  );
}
