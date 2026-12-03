// ImpactScore v1 (Fase 22). PDF, Seção 6: agrega avaliações técnicas, comportamentais e o volume de interações, em
// escala de 1 a 5. Função pura. Pesos iguais como ponto de partida; mudar peso ou regra exige uma versão nova.

export const VERSAO_IMPACTSCORE = "is-1.0";
export const MINIMO_DE_AVALIACOES = 3; // abaixo disso: "novo talento", sem número
const FORCA_DA_MEDIA_GERAL = 3; // suavização: quantas avaliações "fictícias" na média geral
const VOLUME_CHEIO = 20; // interações concluídas que levam o volume a 5

export type Avaliacao = { tecnica: number; comportamental: number };
export type MediasGerais = { tecnica: number; comportamental: number };

export type ImpactScore = {
  versao: string;
  nota: number | null;
  novoTalento: boolean;
  avaliacoes: number;
  detalhe: { tecnica: number | null; comportamental: number | null; volume: number; interacoes: number };
};

const duas = (n: number) => Math.round(n * 100) / 100;

// puxa para a média geral quando há poucas avaliações
const suavizada = (notas: number[], geral: number) =>
  (notas.reduce((s, n) => s + n, 0) + FORCA_DA_MEDIA_GERAL * geral) / (notas.length + FORCA_DA_MEDIA_GERAL);

// escala logarítmica: as primeiras contratações valem mais que as seguintes
export const notaDoVolume = (interacoes: number) => 1 + 4 * Math.min(1, Math.log1p(interacoes) / Math.log1p(VOLUME_CHEIO));

export function calcular(avaliacoes: Avaliacao[], interacoes: number, gerais: MediasGerais): ImpactScore {
  const volume = notaDoVolume(interacoes);
  const tecnica = avaliacoes.length ? suavizada(avaliacoes.map((a) => a.tecnica), gerais.tecnica) : null;
  const comportamental = avaliacoes.length ? suavizada(avaliacoes.map((a) => a.comportamental), gerais.comportamental) : null;
  const novoTalento = avaliacoes.length < MINIMO_DE_AVALIACOES;
  return {
    versao: VERSAO_IMPACTSCORE,
    nota: novoTalento ? null : duas((tecnica! + comportamental! + volume) / 3),
    novoTalento,
    avaliacoes: avaliacoes.length,
    detalhe: {
      tecnica: tecnica === null ? null : duas(tecnica),
      comportamental: comportamental === null ? null : duas(comportamental),
      volume: duas(volume),
      interacoes,
    },
  };
}

// correlação de Pearson; null com menos de 3 pares ou sem variação
export function correlacao(pares: [number, number][]): number | null {
  if (pares.length < 3) return null;
  const media = (i: 0 | 1) => pares.reduce((s, p) => s + p[i], 0) / pares.length;
  const mx = media(0), my = media(1);
  let cov = 0, vx = 0, vy = 0;
  for (const [x, y] of pares) {
    cov += (x - mx) * (y - my);
    vx += (x - mx) ** 2;
    vy += (y - my) ** 2;
  }
  return vx && vy ? cov / Math.sqrt(vx * vy) : null;
}
