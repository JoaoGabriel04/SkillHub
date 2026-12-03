import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen } from "@fortawesome/free-solid-svg-icons";
import { SectionHeader } from "@/components/app/section-header";

// "Qualidades" / "Currículo": o título de seção das outras páginas, com o lápis à direita
export function SectionTitle({ title, onEdit, editLabel }: { title: string; onEdit?: () => void; editLabel?: string }) {
  return (
    <SectionHeader
      title={title}
      acao={
        onEdit && (
          <button type="button" onClick={onEdit} aria-label={editLabel} className="text-muted-foreground transition-colors hover:text-accent-text">
            <FontAwesomeIcon icon={faPen} className="text-[13px]" />
          </button>
        )
      }
    />
  );
}
