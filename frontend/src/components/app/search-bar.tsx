"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
};

// Busca dentro de uma página (Configurações): sublinhado que acende, como o campo do topo
export function SearchBar({ value, onChange, placeholder, label, className }: SearchBarProps) {
  return (
    <div className={cn("busca h-11", className)}>
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[18px] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden className="text-[17px]" />
    </div>
  );
}

// Normaliza para busca sem acento e sem diferenciar maiúsculas
export const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
