import useSWR from "swr";
import useSWRInfinite from "swr/infinite";

const fetcher = (url: string) => fetch(url, { credentials: "include" }).then((res) => {
  if (!res.ok) {
    throw new Error("Erro ao carregar");
  }
  return res.json();
});

export function usePostagens(filters = {}) {
  const { data, error, isLoading, mutate } = useSWR(
    `/api/postagens?tipo=${filters.tipo}&tag=${filters.tag}&busca=${filters.busca}&limit=${filters.limit ?? 20}&cursor=${filters.cursor ?? ""}`,
    fetcher
  );

  return {
    postagens: data?.postagens || [],
    nextCursor: data?.nextCursor,
    isLoading,
    error,
    mutate,
  };
}

export function useCriarPostagem() {
  const { trigger, error, isMutating } = useSWR.mutate;

  const criar = async (dados: {
    tipo: string;
    titulo?: string;
    conteudo: string;
    tags?: string[];
    dataEvento?: string;
  }) => {
    const { data, error: mutateError } = await trigger(
      "/api/postagens",
      fetcher,
      { method: "POST", body: JSON.stringify(dados) }
    );
    return { dadosCriados: data, error: mutateError };
  };

  return { criar, isMutating, error: error as Error };
}

export function usePostagensInfinite(filters = {}) {
  const { data, error, isLoading, size, setSize, error: errorF } = useSWRInfinite(
    (index, previousPageData) => {
      const cursor = previousPageData?.pageData?.nextCursor;
      return `/api/postagens?tipo=${filters.tipo}&tag=${filters.tag}&busca=${filters.busca}&limit=${size ?? 20}&cursor=${cursor}`;
    },
    fetcher
  );

  const postagens = data?.pages.map((page) => page.pageData.postagens).flat() || [];

  return {
    postagens,
    isLoading,
    error: errorF,
    hasMore: data?.hasMore || false,
    setSize,
  };
}