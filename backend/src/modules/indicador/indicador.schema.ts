import { z } from "zod";

// Mês do painel, "AAAA-MM". Sem ele vale o mês atual (horário de Brasília).
export const indicadoresQuerySchema = z.object({
  mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido, use AAAA-MM").optional(),
});

export type IndicadoresQuery = z.infer<typeof indicadoresQuerySchema>;
