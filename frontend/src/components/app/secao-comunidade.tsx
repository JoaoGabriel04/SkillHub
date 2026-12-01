import { useState, useEffect } from "react";
import { usePostagens, usePostagensInfinite } from "../../lib/api/postagens";
import { TagComunica } from "../../lib/enums/tag-comunica";
import { NovaPostagemDialog } from "./nova-postagem-dialog";

const blocos = [
  { chave: "feed", label: "Feed", tipo: "FEED" },
  { chave: "duvidas", label: "Dúvidas", tipo: "DUVIDA" },
  { chave: "eventos", label: "Eventos", tipo: "EVENTO" },
  { chave: "historias", label: "Histórias", tipo: "HISTORIA" },
];

export function SekcaoComunidade() {
  const [tipoFiltro, setTipoFiltro] = useState<string | null>(null);
  const [tagFiltro, setTagFiltro] = useState<string | null>(null);
  const [busca, setBusca] = useState<string>("");
  const [abertoDialog, setAbertoDialog] = useState(false);
  const [usuario, setUsuario] = useState<{ id: string; nome?: string } | undefined>;

  // Carregar usuário do contexto/auth
  useEffect(() => {
    // Em um caso real, viria do contexto de auth
    const userId = localStorage.getItem("userId");
    if (userId) {
      setUsuario({ id: userId, nome: localStorage.getItem("userNome") });
    }
  }, []);

  const {
    postagens,
    isLoading,
    error,
    mutate,
    hasMore,
    setSize,
  } = usePostagensInfinite({
    tipo: tipoFiltro,
    tag: tagFiltro,
    busca,
    limit: 20,
  });

  const toggleFiltro = (tipo: string) => {
    setTipoFiltro(tipoFiltro === tipo ? null : tipo);
    setTagFiltro(null);
  };

  const toggleTag = (tag: string) => {
    if (tagFiltro === tag) setTagFiltro(null);
    else setTagFiltro(tag);
  };

  return (
    <section className="p-4">
      <header className="mb-6">
        <h2 className="text-2xl font-bold">Comunidade</h2>

        <div className="flex gap-2 flex-wrap mb-4">
          {blocos.map((bloco) => (
            <button
              key={bloco.chave}
              onClick={() => toggleFiltro(bloco.tipo)}
              className={`px-3 py-1 border rounded ${
                tipoFiltro === bloco.tipo ? "bg-primary text-white" : ""
              }`}
            >
              {bloco.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {TagComunica.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={`px-2 py-1 border rounded ${
                tagFiltro === tag ? "bg-primary text-white" : ""
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título ou conteúdo..."
            className="padding flex-1 rounded"
          />
          <button
            onClick={() => setAbertoDialog(true)}
            className="bg-primary text-white px-4 py-2 rounded"
          >
            Nova Postagem
          </button>
        </div>
      </header>

      {isLoading && <p>Carregando...</p>}

      {error && <p className="text-red-500">Erro: {error.message}</p>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {blocos.map((bloco) => (
          <div
            key={bloco.chave}
            className={`p-4 rounded ${tipoFiltro === bloco.tipo ? "border-primary" : ""}`}
          >
            <h3 className="font-medium mb-2">{bloco.label}</h3>
            <div>
              {postagens
                .filter((p) => p.tipo === bloco.tipo)
                .slice(0, 3)
                .map((postagem) => (
                  <div
                    key={postagem.id}
                    className="border rounded p-3 min-h-24"
                  >
                    {postagem.titulo && (
                      <p className="font-small overflow-truncate line-clamp-2">
                        {postagem.titulo}
                      </p>
                    )}
                    {postagem.conteudo && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {postagem.conteudo.substring(0, 100)}...
                      </p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      por {postagem.autor?.nome || "Anônimo"} • {new Date(
                        postagem.createdAt
                      ).toLocaleDateString()}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {hasMore && (
        <button
          onClick={() => setSize((prev) => prev + 1)}
          className="mt-4 text-center py-2 border rounded"
        >
          Carregar mais
        </button>
      )}

      {!hasMore && <p className="text-center text-gray-500 mt-4">Nenhum mais postagens</p>}
    </section>
  );
}