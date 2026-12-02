import { z } from "zod";
import { AREAS, ATENDIMENTO, ESPECIALIDADES, ESPECIALIDADES_POR_AREA, OBJETIVOS } from "./preferencia.catalogo.js";

const lista = <T extends [string, ...string[]]>(valores: T, minimo: number, mensagem: string) =>
  z
    .array(z.enum(valores, { error: "Opção inválida" }))
    .min(minimo, mensagem)
    .refine((v) => new Set(v).size === v.length, "Opções repetidas");

// Ou a pessoa pula, ou responde: áreas, objetivos e atendimento obrigatórios; especialidades opcionais e só das áreas marcadas
export const salvarPreferenciasSchema = z.union([
  z.object({ pulado: z.literal(true) }),
  z
    .object({
      pulado: z.literal(false).optional(),
      areas: lista([...AREAS] as [string, ...string[]], 1, "Escolha ao menos uma área"),
      objetivos: lista([...OBJETIVOS] as [string, ...string[]], 1, "Escolha ao menos um objetivo"),
      especialidades: lista(ESPECIALIDADES as [string, ...string[]], 0, ""),
      atendimento: lista([...ATENDIMENTO] as [string, ...string[]], 1, "Escolha uma preferência de atendimento"),
    })
    .refine((d) => d.especialidades.every((e) => d.areas.some((a) => ESPECIALIDADES_POR_AREA[a]?.includes(e))), {
      message: "Há especialidade de uma área que você não marcou",
      path: ["especialidades"],
    }),
]);

export type SalvarPreferenciasInput = z.infer<typeof salvarPreferenciasSchema>;
