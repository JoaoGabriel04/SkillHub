import { z } from "zod";
import { ROTULOS_TAG, TIPOS_API } from "./postagem.map.js";

// Regras por tipo (docs/especificacoes/SKILLHUB_COMUNIDADE_INICIO.md, Seção 4.2)
const texto = (min: number, max: number, nome: string) =>
  z.string({ error: `Informe ${nome}` }).trim().min(min, `${nome}: mínimo de ${min} caracteres`).max(max, `${nome}: máximo de ${max} caracteres`);

const tags = z
  .array(z.enum(ROTULOS_TAG, { error: "Tag inválida" }))
  .max(3, "Escolha no máximo 3 tags")
  .refine((t) => new Set(t).size === t.length, "Tags repetidas")
  .default([]);

// campo que não existe naquele tipo: se vier preenchido, é erro
const proibido = (nome: string) => z.null({ error: `Esse tipo de postagem não tem ${nome}` }).optional();
const opcional = (max: number, nome: string) => z.string().trim().max(max, `${nome}: máximo de ${max} caracteres`).optional().default("");

export const criarPostagemSchema = z.discriminatedUnion(
  "tipo",
  [
    z.object({ tipo: z.literal("feed"), titulo: proibido("título"), conteudo: texto(10, 1000, "o texto"), dataEvento: proibido("data"), tags }),
    z.object({ tipo: z.literal("duvida"), titulo: texto(8, 120, "o título"), conteudo: opcional(500, "o texto"), dataEvento: proibido("data"), tags }),
    z.object({
      tipo: z.literal("evento"),
      titulo: texto(5, 80, "o título"),
      conteudo: opcional(500, "o texto"),
      // "AAAA-MM-DD"; guardada ao meio-dia UTC para o dia não mudar com o fuso
      dataEvento: z.iso
        .date({ error: "Informe a data do evento" })
        .transform((d) => new Date(`${d}T12:00:00.000Z`))
        .refine((d) => d.getTime() > Date.now(), "A data do evento precisa ser futura"),
      tags,
    }),
    z.object({ tipo: z.literal("historia"), titulo: texto(5, 80, "o título"), conteudo: texto(20, 1000, "o texto"), dataEvento: proibido("data"), tags }),
  ],
  { error: "Tipo de postagem inválido" }
);

export const listarPostagensSchema = z.object({
  tipo: z.enum(TIPOS_API).optional(),
  tag: z.enum(ROTULOS_TAG).optional(),
  busca: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().uuid("Cursor inválido").optional(),
});

export type CriarPostagemInput = z.infer<typeof criarPostagemSchema>;
export type ListarPostagensInput = z.infer<typeof listarPostagensSchema>;
