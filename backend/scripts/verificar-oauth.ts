// Teste do login social, chamado pelo e2e. Chama o service direto, com as respostas do Google e do Discord
// simuladas (nenhuma chamada sai da máquina): só entra quem o provedor diz que confirmou o e-mail.
//
//   docker compose exec backend npx tsx scripts/verificar-oauth.ts
//
// Imprime na última linha um JSON com os resultados ({ nome, ok, info }[]). Apaga o que criou (e-mails e2e.*).
import "dotenv/config";
import prisma from "../src/configs/prisma.js";
import authService from "../src/modules/auth/auth.service.js";
import { AppError } from "../src/utils/AppError.js";

const resultados: { nome: string; ok: boolean; info?: string }[] = [];
const ok = (nome: string, cond: boolean, info?: unknown) => resultados.push({ nome, ok: cond, info: info === undefined ? undefined : String(info) });

let perfil: Record<string, unknown> = {};
globalThis.fetch = (async (url: string | URL | Request) =>
  Response.json(String(url).includes("token") ? { access_token: "simulado" } : perfil)) as typeof fetch;

const limpar = () => prisma.user.deleteMany({ where: { email: { startsWith: "e2e.social" } } });
const conta = (email: string) => prisma.user.findUnique({ where: { email } });
const recusa = async (entrar: () => Promise<unknown>) => {
  try {
    await entrar();
    return "entrou";
  } catch (err) {
    return err instanceof AppError ? `${err.statusCode} ${err.message}` : String(err);
  }
};
const NEGADO = "403 O provedor não confirmou este e-mail";

const provedores = [
  { nome: "Google", entrar: () => authService.googleCallback("codigo"), campo: "verified_email", id: "googleId" as const, extra: { name: "Nome da Rede" } },
  { nome: "Discord", entrar: () => authService.discordCallback("codigo"), campo: "verified", id: "discordId" as const, extra: { username: "nome_da_rede" } },
];

try {
  await limpar();
  for (const p of provedores) {
    const base = p.nome.toLowerCase();
    const dona = `e2e.social.${base}.dona@example.com`;
    const nova = `e2e.social.${base}.nova@example.com`;
    await prisma.user.create({ data: { email: dona, fullName: "Nome Escolhido", urlPhoto: "https://exemplo.test/foto.png", password: "hash", profileComplete: true, perfil: "Cliente" } });
    const resposta = (email: string, verificado?: boolean) => {
      perfil = { id: `${base}-${email}`, email, ...p.extra, ...(verificado === undefined ? {} : { [p.campo]: verificado }) };
    };

    for (const [rotulo, verificado] of [["não confirmado", false], ["sem a informação", undefined]] as const) {
      resposta(dona, verificado);
      const r = await recusa(p.entrar);
      ok(`oauth ${p.nome}: e-mail ${rotulo} não entra em conta existente nem a vincula`, r === NEGADO && (await conta(dona))?.[p.id] === null, r);
    }
    resposta(nova, false);
    const r = await recusa(p.entrar);
    ok(`oauth ${p.nome}: e-mail não confirmado não cria conta`, r === NEGADO && (await conta(nova)) === null, r);

    resposta(dona.toUpperCase(), true);
    perfil.id = `${base}-dona`;
    const { user } = await p.entrar();
    const depois = await conta(dona);
    ok(`oauth ${p.nome}: e-mail confirmado entra na mesma conta, com nome e foto preservados`,
      user.id === depois?.id && depois[p.id] === `${base}-dona` && depois.fullName === "Nome Escolhido" && depois.urlPhoto === "https://exemplo.test/foto.png",
      JSON.stringify({ nome: depois?.fullName, foto: depois?.urlPhoto }));

    resposta(nova, true);
    const criado = await p.entrar();
    ok(`oauth ${p.nome}: e-mail confirmado e novo cria a conta, sem foto da rede`, criado.user.email === nova && (await conta(nova))?.urlPhoto === null, criado.user.email);
  }
} finally {
  await limpar();
  await prisma.$disconnect();
}

console.log(JSON.stringify(resultados));
