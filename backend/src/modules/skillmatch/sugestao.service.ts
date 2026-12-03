// Lado do cliente (Fases 21B2 e 21D): "Talentos que podem atender" um pedido, convite e registro do que o cliente fez.
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import prisma from "../../configs/prisma.js";
import { dosTalentos } from "../impactscore/impactscore.service.js";
import { AppError } from "../../utils/AppError.js";
import { CATEGORIA_DA_AREA, MAXIMO, VERSAO } from "../recomendacao/baseline.js";
import { historicoDosClientes, MAXIMO_DE_CANDIDATOS, paraPedido, paraPedidoSelect, paraTalento, paraTalentoSelect } from "./dados.repository.js";
import { grupoDe } from "./grupo.js";
import { VERSAO_V1 } from "./pontuacao.js";
import { talentosParaPedido, type Item } from "./ranking.js";

export type PassoDoCliente = "convidadaEm" | "dispensadaEm" | "utilEm";

// só quem publicou, e só com o pedido aberto
async function pedidoDoAutor(servicoId: string, usuarioId: string) {
  const naoEncontrado = () => new AppError("Pedido não encontrado", 404);
  if (!z.uuid().safeParse(servicoId).success) throw naoEncontrado();
  const servico = await prisma.servico.findUnique({ where: { id: servicoId }, select: { ...paraPedidoSelect, autorId: true, status: true } });
  if (!servico || (servico.status === "CANCELADO" && servico.autorId !== usuarioId)) throw naoEncontrado();
  if (servico.autorId !== usuarioId) throw new AppError("Só quem publicou o pedido vê as sugestões", 403);
  if (servico.status !== "ABERTO") throw new AppError("As sugestões são para pedidos abertos", 409);
  return servico;
}

// colaboradores com perfil completo, ligados à categoria (questionário ou habilidade) ou a uma habilidade pedida,
// que ainda não se candidataram e que o autor não dispensou neste pedido
function candidatos(servicoId: string, autorId: string, categoria: string, habilidadeIds: string[]): Prisma.UserWhereInput {
  const areas = Object.keys(CATEGORIA_DA_AREA).filter((a) => CATEGORIA_DA_AREA[a] === categoria);
  return {
    id: { not: autorId },
    perfil: "Colaborador",
    profileComplete: true,
    candidaturasEnviadas: { none: { servicoId } },
    sugestoesRecebidas: { none: { servicoId, dispensadaEm: { not: null } } },
    OR: [
      { preferencia: { areas: { hasSome: areas } } },
      { habilidades: { some: { habilidade: { categoria: categoria as Prisma.EnumCategoriaServicoFilter["equals"] } } } },
      { habilidades: { some: { habilidadeId: { in: habilidadeIds } } } },
    ],
  };
}

// o que o cliente vê de um talento: nome, foto, cidade e habilidades. Nada de contato, documento ou nascimento.
const vitrine = {
  id: true,
  fullName: true,
  urlPhoto: true,
  cidade: true,
  habilidades: { select: { habilidade: { select: { nome: true } } }, orderBy: { nivel: "desc" }, take: 6 },
} satisfies Prisma.UserSelect;

const sugestaoService = {
  async listar(servicoId: string, clienteId: string) {
    const servico = await pedidoDoAutor(servicoId, clienteId);
    const pedido = paraPedido(servico);
    const where = candidatos(servicoId, clienteId, pedido.categoria, pedido.habilidades.map((h) => h.habilidadeId));
    const grupo = await grupoDe(clienteId);
    const versao = grupo === "V1" ? VERSAO_V1 : VERSAO;

    let itens: (Pick<Item, "id" | "motivos"> & Partial<Item>)[];
    if (grupo === "V1") {
      const [talentos, historico] = await Promise.all([
        prisma.user.findMany({ where, select: paraTalentoSelect, orderBy: { createdAt: "desc" }, take: MAXIMO_DE_CANDIDATOS }),
        historicoDosClientes(),
      ]);
      itens = talentosParaPedido(pedido, clienteId, talentos.map(paraTalento), historico, new Date(), MAXIMO);
    } else {
      // baseline v0: os cadastrados mais recentes da área
      const talentos = await prisma.user.findMany({ where, select: { id: true }, orderBy: { createdAt: "desc" }, take: MAXIMO });
      itens = talentos.map((t) => ({ id: t.id, motivos: ["AREA_DE_INTERESSE"] }));
    }

    if (itens.length) {
      await prisma.sugestaoTalento.createMany({
        data: itens.map((i, posicao) => ({
          servicoId,
          talentoId: i.id,
          clienteId,
          versao,
          grupo,
          posicao: posicao + 1,
          motivos: i.motivos,
          pontuacao: i.pontuacao,
          componentes: i.componentes,
        })),
        skipDuplicates: true,
      });
    }

    const ids = itens.map((i) => i.id);
    const [pessoas, registros, indices] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: ids } }, select: vitrine }),
      prisma.sugestaoTalento.findMany({
        where: { servicoId, versao, talentoId: { in: ids } },
        select: { id: true, talentoId: true, convidadaEm: true, utilEm: true },
      }),
      dosTalentos(ids),
    ]);
    const pessoa = new Map(pessoas.map((p) => [p.id, p]));
    const registro = new Map(registros.map((r) => [r.talentoId, r]));
    return itens.map((i) => {
      const p = pessoa.get(i.id)!;
      const r = registro.get(i.id)!;
      return {
        sugestaoId: r.id,
        motivos: i.motivos,
        convidado: !!r.convidadaEm,
        util: !!r.utilEm,
        impactScore: indices.get(p.id)!.nota, // null: novo talento
        talento: { id: p.id, fullName: p.fullName, urlPhoto: p.urlPhoto, cidade: p.cidade, habilidades: p.habilidades.map((h) => h.habilidade.nome) },
      };
    });
  },

  // convidar, "Foi útil" e dispensar: só o cliente do pedido; a primeira data fica
  async marcar(clienteId: string, id: string, passo: PassoDoCliente) {
    const naoEncontrada = () => new AppError("Sugestão não encontrada", 404);
    if (!z.uuid().safeParse(id).success) throw naoEncontrada();
    const sugestao = await prisma.sugestaoTalento.findUnique({ where: { id }, select: { clienteId: true, servico: { select: { status: true } } } });
    if (!sugestao) throw naoEncontrada();
    if (sugestao.clienteId !== clienteId) throw new AppError("Esta sugestão é de outra pessoa", 403);
    if (passo === "convidadaEm" && sugestao.servico?.status !== "ABERTO") throw new AppError("O pedido não está mais aberto", 409);
    await prisma.sugestaoTalento.updateMany({ where: { id, [passo]: null }, data: { [passo]: new Date() } });
  },
};

export default sugestaoService;
