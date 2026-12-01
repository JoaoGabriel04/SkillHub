import { z } from "zod";

const nota = (mensagem: string) =>
  z
    .number({ error: mensagem })
    .int("A nota precisa ser um número inteiro de 1 a 5")
    .min(1, "A nota precisa ser de 1 a 5")
    .max(5, "A nota precisa ser de 1 a 5");

// Fase 18C: a nota ganha duas dimensões (PDF, Seção 6: avaliações técnicas e comportamentais).
// - notaComportamental: sempre.
// - notaTecnica: só quando se avalia quem prestou o serviço ou vendeu o produto; para cliente e comprador ela não existe.
//   Quem exige ou recusa a técnica é o avaliacao.service, que sabe quem está sendo avaliado.
// A nota geral (Avaliacao.nota) não vem do corpo: o service a calcula.
export const avaliarSchema = z.object({
  notaTecnica: nota("A nota técnica precisa ser um número de 1 a 5").nullable().optional(),
  notaComportamental: nota("Escolha uma nota comportamental de 1 a 5"),
  // opcional; vazio vira null
  comentario: z
    .string()
    .trim()
    .max(500, "O comentário pode ter no máximo 500 caracteres")
    .nullable()
    .optional()
    .transform((c) => c || null),
});

export const listarAvaliacoesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().uuid("Cursor inválido").optional(),
});

export type AvaliarInput = z.infer<typeof avaliarSchema>;
export type ListarAvaliacoesInput = z.infer<typeof listarAvaliacoesSchema>;
