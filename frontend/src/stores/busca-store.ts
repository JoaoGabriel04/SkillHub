import { create } from "zustand";

// O campo de busca mora no topo da casca; Serviços, Produtos e Comunidade leem daqui o que foi digitado.
// O termo guarda a rota onde foi escrito, para não vazar de uma página para a outra.
type Busca = { rota: string; termo: string; definir: (rota: string, termo: string) => void };

export const useBuscaStore = create<Busca>((set) => ({ rota: "", termo: "", definir: (rota, termo) => set({ rota, termo }) }));

export function useBusca(rota: string): [string, (termo: string) => void] {
  const termo = useBuscaStore((s) => (s.rota === rota ? s.termo : ""));
  const definir = useBuscaStore((s) => s.definir);
  return [termo, (t: string) => definir(rota, t)];
}
