// Células hexagonais acesas de um total: compatibilidade de um pedido e nível de uma habilidade
export function Celulas({ acesas, total, rotulo }: { acesas: number; total: number; rotulo: string }) {
  return (
    <span role="img" aria-label={rotulo} className="celulas">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} data-on={i < acesas ? "" : undefined} />
      ))}
    </span>
  );
}
