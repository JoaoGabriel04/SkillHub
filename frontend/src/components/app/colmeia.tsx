import { useId } from "react";
import { HEX_COLORS } from "@/lib/brand";

// Arte de assinatura das capas: células hexagonais como as do logo, que se adensam para a direita.
// O sorteio parte de uma semente, então o desenho é sempre o mesmo (servidor e navegador).
const R = 13;
const L = Math.sqrt(3) * R;

function sorteio(semente: number) {
  let s = semente * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

const pontos = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = ((60 * k - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

export function Colmeia({ semente, colunas = 22, linhas = 8, className }: { semente: number; colunas?: number; linhas?: number; className?: string }) {
  const id = useId();
  const rnd = sorteio(semente);
  const largura = colunas * L + L / 2;
  const altura = linhas * 1.5 * R + R;
  const celulas: { p: string; o: number; atraso: number | null }[] = [];
  for (let li = 0; li < linhas; li++) {
    for (let c = 0; c < colunas; c++) {
      const forca = (c / colunas) ** 1.7;
      if (rnd() > forca * 1.15) continue;
      celulas.push({
        p: pontos(c * L + (li % 2 ? L / 2 : 0) + L / 2, li * 1.5 * R + R, R - 1.6),
        o: Number(Math.min(1, forca * (0.25 + rnd() * 0.75)).toFixed(2)),
        atraso: rnd() < 0.09 ? Number((rnd() * 6).toFixed(1)) : null,
      });
    }
  }
  return (
    <svg aria-hidden viewBox={`0 0 ${largura.toFixed(0)} ${altura.toFixed(0)}`} preserveAspectRatio="xMaxYMid slice" className={className}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={largura} y2={altura}>
          <stop offset="0" stopColor={HEX_COLORS[0]} />
          <stop offset="0.6" stopColor={HEX_COLORS[1]} />
          <stop offset="1" stopColor={HEX_COLORS[3]} />
        </linearGradient>
      </defs>
      {celulas.map((c) => (
        <polygon
          key={c.p}
          points={c.p}
          fill={`url(#${id})`}
          fillOpacity={c.o}
          className={c.atraso === null ? undefined : "pisca"}
          style={c.atraso === null ? undefined : { animationDelay: `-${c.atraso}s` }}
        />
      ))}
    </svg>
  );
}
