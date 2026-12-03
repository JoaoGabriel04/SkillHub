// Carrega o catálogo padronizado de habilidades (Fase 21A) a partir de habilidades-catalogo.json, extraído das
// Seções 3 e 4 de docs/skillmatch_catalogo_e_recomendacoes.md. Idempotente: pode rodar de novo sem duplicar.
// Não reativa o que foi desativado (regra 8 do catálogo).
//
// Uso (no container): docker compose exec backend npm run habilidades:carregar
import "dotenv/config";
import { readFileSync } from "node:fs";
import type { CategoriaServico, TipoHabilidade } from "@prisma/client";
import prisma from "../src/configs/prisma.js";

type Item = { nome: string; tipo: TipoHabilidade; categoria: CategoriaServico | null; area: string };

// termos alternativos que apontam para o mesmo item (regras 4 e 5 do catálogo); só valem se o nome existir
const SINONIMOS: Record<string, string[]> = {
  JavaScript: ["JS"],
  TypeScript: ["TS"],
  "Node.js": ["Node", "NodeJS"],
  React: ["ReactJS", "React.js"],
  "Next.js": ["NextJS"],
  PostgreSQL: ["Postgres"],
  "UI Design": ["Design de interface"],
  "UX Design": ["Experiência do usuário"],
  Photoshop: ["Adobe Photoshop"],
  Illustrator: ["Adobe Illustrator"],
  Excel: ["Planilhas"],
};

try {
  const itens: Item[] = JSON.parse(readFileSync(new URL("./habilidades-catalogo.json", import.meta.url), "utf-8"));
  for (const { nome, tipo, categoria, area } of itens) {
    await prisma.habilidade.upsert({ where: { nome }, create: { nome, tipo, categoria, area }, update: { tipo, categoria, area } });
  }
  let sinonimos = 0;
  for (const [nome, termos] of Object.entries(SINONIMOS)) {
    const habilidade = await prisma.habilidade.findUnique({ where: { nome }, select: { id: true } });
    if (!habilidade) continue;
    for (const termo of termos) {
      await prisma.habilidadeSinonimo.upsert({ where: { termo }, create: { termo, habilidadeId: habilidade.id }, update: { habilidadeId: habilidade.id } });
      sinonimos++;
    }
  }
  console.log(`Catálogo carregado: ${itens.length} habilidades e ${sinonimos} sinônimos.`);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
