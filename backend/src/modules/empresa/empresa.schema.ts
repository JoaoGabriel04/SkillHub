import { z } from "zod";

export const ETAPAS = ["INTERESSE", "CONVERSANDO", "CONTRATADO", "DESCARTADO"] as const;

export const listarTalentosSchema = z.object({
  qualidade: z.string().trim().max(40).optional(),
  cidade: z.string().trim().max(60).optional(),
  notaMinima: z.coerce.number().min(1).max(5).optional(),
  somenteNovos: z.enum(["true", "false"]).optional(),
  ordem: z.enum(["recentes", "media"]).default("recentes"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.uuid().optional(),
});

export const salvarSchema = z.object({ talentoId: z.uuid() });

export const mudarSchema = z
  .object({
    etapa: z.enum(ETAPAS).optional(),
    nota: z.string().trim().max(300, "A nota vai até 300 caracteres").nullable().optional(),
  })
  .refine((d) => d.etapa !== undefined || d.nota !== undefined, { message: "Informe a etapa ou a nota" });

export type ListarTalentosInput = z.infer<typeof listarTalentosSchema>;
export type MudarInput = z.infer<typeof mudarSchema>;
