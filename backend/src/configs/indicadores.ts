// Acesso ao painel de indicadores (Fase 22A). Ainda não existe papel de administrador (pergunta 9 do documento de
// decisões), então o acesso é uma lista de e-mails em INDICADORES_EMAILS, separados por vírgula. Lida a cada uso,
// como a taxa da plataforma. Lista vazia ou ausente: ninguém vê o painel.
export const emailsDosIndicadores = (): string[] =>
  (process.env.INDICADORES_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

export const podeVerIndicadores = (email: string) => emailsDosIndicadores().includes(email.trim().toLowerCase());
