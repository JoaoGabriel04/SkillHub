// Destaques editoriais da plataforma (banners de guias): conteúdo fixo até haver um papel de administrador.

// Banner do carrossel do topo (campanhas da plataforma)
export type Destaque = {
  id: string;
  chamada: string; // "Guia completo:"
  titulo: string; // "Como fazer venda de"
  realce: string; // trecho colorido do título
  cta: string;
};

export const DESTAQUES: Destaque[] = [
  { id: "d1", chamada: "Guia completo:", titulo: "Como fazer venda de", realce: "cursos online", cta: "Download" },
  { id: "d2", chamada: "Guia essencial:", titulo: "Como montar o seu", realce: "portfólio online", cta: "Download" },
];

export async function getDestaques(): Promise<Destaque[]> {
  return Promise.resolve(DESTAQUES);
}

// banner fixo do Início
export const GUIA_ESSENCIAL = {
  titulo: "Guia essencial",
  descricao: "Como montar o seu portfólio online e conseguir os primeiros clientes na plataforma.",
  cta: "Ver mais",
  href: "/comunidade",
};
