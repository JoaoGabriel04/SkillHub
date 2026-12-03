import Image from "next/image";
import { AVATAR_CORES, AVATAR_INICIAL } from "@/lib/brand";
import { cn } from "@/lib/utils";

// Foto do usuário (urlPhoto, Cloudinary) ou iniciais sobre uma cor derivada do nome, sempre num hexágono.

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

function corDoNome(nome: string) {
  let hash = 0;
  for (const c of nome) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_CORES[hash % AVATAR_CORES.length];
}

type AvatarProps = { nome: string; src?: string | null; size: number; className?: string };

export function Avatar({ nome, src, size, className }: AvatarProps) {
  const medida = { width: size, height: Math.round(size * 1.1547) };
  if (src) {
    return (
      <Image
        src={src}
        alt={nome}
        width={medida.width}
        height={medida.height}
        className={cn("hexa shrink-0 object-cover", className)}
        style={medida}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={nome}
      className={cn("hexa flex shrink-0 items-center justify-center font-jersey-25", className)}
      style={{ ...medida, backgroundColor: corDoNome(nome), color: AVATAR_INICIAL, fontSize: size * 0.42 }}
    >
      {iniciais(nome)}
    </span>
  );
}
