import { z } from "zod";

export const MAXIMO_NO_PERFIL = 20;
export const MAXIMO_NO_PEDIDO = 8;

const habilidadeId = z.uuid("Habilidade inválida");
const nivel = z.number().int("Nível inválido").min(1, "O nível vai de 1 a 4").max(4, "O nível vai de 1 a 4");
const semRepetir = (l: { habilidadeId: string }[]) => new Set(l.map((h) => h.habilidadeId)).size === l.length;

export const listarHabilidadesSchema = z.object({ q: z.string().trim().max(60).optional() });

export const habilidadesDoPerfilSchema = z.object({
  habilidades: z
    .array(
      z.object({
        habilidadeId,
        nivel,
        anos: z.number().int("Anos inválidos").min(0, "Anos inválidos").max(60, "Anos inválidos").nullable().optional().default(null),
      })
    )
    .max(MAXIMO_NO_PERFIL, `Escolha no máximo ${MAXIMO_NO_PERFIL} habilidades`)
    .refine(semRepetir, "Há habilidade repetida"),
});

export const habilidadesDoPedido = z
  .array(z.object({ habilidadeId, obrigatoria: z.boolean().default(false), nivelMinimo: nivel.nullable().optional().default(null) }))
  .max(MAXIMO_NO_PEDIDO, `Um pedido pode ter no máximo ${MAXIMO_NO_PEDIDO} habilidades`)
  .refine(semRepetir, "Há habilidade repetida");

export type HabilidadesDoPerfilInput = z.infer<typeof habilidadesDoPerfilSchema>;
export type HabilidadesDoPedidoInput = z.infer<typeof habilidadesDoPedido>;
