// Mostra ou troca o grupo do teste A/B de uma conta (para demonstração; trocar contamina a medida dessa pessoa).
// Uso (no container): docker compose exec backend npm run skillmatch:grupo -- --email a@b.com [--grupo V1|CONTROLE]
import "dotenv/config";
import prisma from "../src/configs/prisma.js";
import { grupoDe } from "../src/modules/skillmatch/grupo.js";

const valor = (nome: string) => {
  const i = process.argv.indexOf(`--${nome}`);
  return i < 0 ? undefined : process.argv[i + 1];
};

try {
  const email = valor("email");
  const grupo = valor("grupo");
  if (!email || (grupo && grupo !== "V1" && grupo !== "CONTROLE")) throw new Error("Uso: --email <e-mail> [--grupo V1|CONTROLE]");
  const usuario = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!usuario) throw new Error("Conta não encontrada");
  if (grupo) await prisma.participacaoSkillMatch.upsert({ where: { userId: usuario.id }, create: { userId: usuario.id, grupo }, update: { grupo } });
  console.log(`Grupo: ${await grupoDe(usuario.id)}`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
