import { faCoins, faCode, faLocationDot, faClock } from "@fortawesome/free-solid-svg-icons";
import useSWR from "swr";
import { chaveRecomendacoes, getRecomendacoes, MOTIVO } from "@/lib/recomendacoes";
import { useAuthStore } from "@/stores/auth-store";

// Os quatro critérios que o SkillMatch já devolve como motivo, mostrados como células.
// Só existem para pedidos que o servidor recomendou a este colaborador: nos outros, nada aparece.
export const CRITERIOS = [
  { rotulo: "Tem a habilidade", motivos: ["COMBINA_COM_SUAS_HABILIDADES"], icone: faCode },
  { rotulo: "Perto de você", motivos: ["MESMO_BAIRRO", "MESMA_CIDADE"], icone: faLocationDot },
  { rotulo: "Prazo próximo", motivos: ["PRAZO_PROXIMO"], icone: faClock },
  { rotulo: "Valor compatível", motivos: ["VALOR_COMPATIVEL"], icone: faCoins },
];

export const atendidos = (motivos: string[]) => CRITERIOS.map((c) => c.motivos.some((m) => motivos.includes(m)));
export const textoDosMotivos = (motivos: string[]) => motivos.map((m) => MOTIVO[m] ?? m).slice(0, 2).join(" · ");

export function useRecomendacoes() {
  const user = useAuthStore((s) => s.user);
  const colaborador = user?.perfil === "Colaborador";
  return useSWR(colaborador ? chaveRecomendacoes(user!.id) : null, getRecomendacoes, { revalidateOnFocus: false });
}
