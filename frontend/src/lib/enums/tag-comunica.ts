export const TagComunica = {
  DOACOES: "DOACOES",
  EMPREGOS: "EMPREGOS",
  EVENTOS: "EVENTOS",
  MINI_CURSOS: "MINI_CURSOS",
} as const;

export type TagComunicaValue = typeof TagComunica[keyof typeof TagComunica];

export const enumTags: TagComunicaValue[] = [
  "DOACOES",
  "EMPREGOS",
  "EVENTOS",
  "MINI_CURSOS",
];