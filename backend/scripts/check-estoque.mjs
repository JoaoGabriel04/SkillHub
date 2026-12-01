// Fase 18C: Produto.estoque só é escrito pelo produto.repository (updateMany condicional, nunca "lê, confere e grava").
// Diferente do check:creditos, a palavra "estoque" aparece em muitos lugares legítimos (schemas, respostas, serviços),
// então este script não procura a palavra: procura ESCRITAS no model Produto fora do repositório:
//   - chamadas prisma.produto / tx.produto com create, createMany, update, updateMany, upsert, delete ou deleteMany;
//   - escritas aninhadas a partir do User (produtosVendidos: { create ... });
//   - SQL cru (UPDATE, INSERT, DELETE) na tabela "Produto".
// Cobre src, prisma/seed.ts e scripts. A lista de exceções abaixo é explícita e cada uma tem o motivo.
// Uso: npm run check:estoque
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = new URL("..", import.meta.url).pathname;
const PERMITIDO = join(RAIZ, "src/modules/produto/produto.repository.ts");
// arquivo -> motivo. Só produtos de teste ou de exemplo, em ambiente de desenvolvimento; nada aqui roda em produção.
const EXCECOES = new Map([
  [join(RAIZ, "scripts/verificar-taxa.ts"), "cria produtos de teste para o cenário com taxa de 15%"],
  [join(RAIZ, "prisma/seed.ts"), "dados de exemplo do ambiente de desenvolvimento (upsert por id fixo)"],
]);

const arquivos = (dir) =>
  readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : /\.(ts|mjs)$/.test(nome) ? [caminho] : [];
  });

const ESCRITAS = [
  { re: /\.produto\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\b/, motivo: "escrita direta no model Produto" },
  { re: /\bprodutosVendidos\s*:\s*\{[^}]*\b(create|createMany|update|updateMany|upsert|delete|deleteMany|connectOrCreate|set)\b/, motivo: "escrita aninhada em produtosVendidos" },
];
const SQL_CRU = /(UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+"?Produto"?\b/i;

let falhas = 0;
const falha = (arquivo, linha, texto, motivo) => {
  falhas++;
  console.log(`FALHA ${relative(RAIZ, arquivo)}:${linha}  ${texto.trim()}  (${motivo})`);
};

for (const arquivo of [...arquivos(join(RAIZ, "src")), join(RAIZ, "prisma/seed.ts"), ...arquivos(join(RAIZ, "scripts"))]) {
  if (arquivo === PERMITIDO || arquivo === join(RAIZ, "scripts/check-estoque.mjs")) continue;
  if (EXCECOES.has(arquivo)) continue;
  const linhas = readFileSync(arquivo, "utf8").split("\n");
  linhas.forEach((linha, i) => {
    const codigo = linha.replace(/\/\/.*$/, ""); // um comentário que cita a regra não conta
    for (const { re, motivo } of ESCRITAS) if (re.test(codigo)) falha(arquivo, i + 1, linha, motivo);
    if (SQL_CRU.test(codigo)) falha(arquivo, i + 1, linha, "SQL cru na tabela Produto");
  });
}
console.log(falhas ? `\n${falhas} escrita(s) em Produto fora do produto.repository.` : "Produto só é escrito pelo produto.repository (exceções: " + [...EXCECOES.values()].join("; ") + ").");
process.exit(falhas ? 1 : 0);
