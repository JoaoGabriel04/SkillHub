import { createHash } from "node:crypto";
import prisma from "../../configs/prisma.js";

// Teste A/B (D15): CONTROLE vê o baseline v0 e V1 vê a pontuação v1. O grupo sai do hash do id e fica gravado, para não
// mudar se a regra de sorteio mudar. Trocar à mão (para demonstração): npm run skillmatch:grupo.
export type Grupo = "CONTROLE" | "V1";

export const grupoSorteado = (userId: string): Grupo => (createHash("sha256").update(userId).digest()[0] % 2 === 0 ? "V1" : "CONTROLE");

export async function grupoDe(userId: string): Promise<Grupo> {
  const linha = await prisma.participacaoSkillMatch.upsert({
    where: { userId },
    create: { userId, grupo: grupoSorteado(userId) },
    update: {},
    select: { grupo: true },
  });
  return linha.grupo === "V1" ? "V1" : "CONTROLE";
}
