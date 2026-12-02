import { useState } from "react";
import { useCriarPostagem } from "../../lib/api/postagens";
import { TagComunica } from "../../lib/enums/tag-comunica";

interface TipoPostagem {
  value: "FEED" | "DUVIDA" | "EVENTO" | "HISTORIA";
  label: string;
  descricao: string;
}

const tipos: TipoPostagem[] = [
  { value: "FEED", label: "Feed", descricao: "Postagem sem título, 10 a 1000 caracteres" },
  { value: "DUVIDA", label: "Dúvida", descricao: "Título 8 a 120 caracteres, conteúdo opcional" },
  { value: "EVENTO", label: "Evento", descricao: "Título 5 a 80 caracteres, data obrigatória e futura" },
  { value: "HISTORIA", label: "História", descricao: "Título 5 a 80 caracteres, conteúdo 20 a 1000 caracteres" },
];

const enumTags = ["DOACOES", "EMPREGOS", "EVENTOS", "MINI_CURSOS"] as const;

export function NovaPostagemDialog({
  aberto,
  setAberto,
  usuario,
}: {
  aberto: boolean;
  setAberto: (v: boolean) => void;
  usuario?: { id: string; nome?: string };
}) {
  const [tipo, setTipo] = useState<"FEED" | "DUVIDA" | "EVENTO" | "HISTORIA">("FEED");
  const [titulo, setTitulo] = useState<string>("");
  const [conteudo, setConteudo] = useState<string>("");
  const [tags, setTags] = useState<string[]>([]);
  const [dataEvento, setDataEvento] = useState<Date | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const { criar, isMutating } = useCriarPostagem();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    const dados = {
      tipo,
      titulo: tipo !== "FEED" ? titulo : undefined,
      conteudo,
      tags: tags.length > 0 ? tags : undefined,
      dataEvento: tipo === "EVENTO" ? dataEvento?.toISOString() : undefined,
    };

    const result = await criar(dados);
    if (result.error) {
      setErro(result.error.message);
      return;
    }
    setAberto(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 hidden items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
        <h2 className="text-xl font-semibold mb-4">Nova Postagem na Comunidade</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Tipo</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as any)}
            className="w-full padding border rounded"
          >
            <option value="FEED">Feed</option>
            <option value="DUVIDA">Dúvida</option>
            <option value="EVENTO">Evento</option>
            <option value="HISTORIA">História</option>
          </select>
        </div>

        {tipo === "EVENTO" && (
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Data do evento</label>
            <input
              type="date"
              value={dataEvento?.toISOString().split("T")[0] || ""}
              onChange={(e) => setDataEvento(e.target.value ? new Date(e.target.value) : null)}
              className="w-full padding border rounded"
            />
          </div>
        )}

        {tipo !== "FEED" && (
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Título</label>
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={120}
              className="w-full padding border rounded"
              placeholder="Digite o título..."
            />
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Conteúdo</label>
          <textarea
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            rows={4}
            maxLength={1000}
            className="w-full padding border rounded resize-none"
            placeholder="O que está pensando?..."
          ></textarea>
          {tipo === "FEED" && (
            <p className="text-xs text-gray-500 mt-1">Mínimo 10 caracteres</p>
          )}
          {tipo === "HISTORIA" && (
            <p className="text-xs text-gray-500 mt-1">Entre 20 e 1000 caracteres</p>
          )}
        </div>

        {tipo === "EVENTO" && (
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Tags (máx. 3)</label>
            <div className="grid grid-cols-2 gap-1">
              {enumTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => {
                    setTags((prev) => {
                      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
                      return prev.length < 3 ? [...prev, tag] : prev;
                    });
                  }}
                  className={`padding rounded ${
                    tags.includes(tag) ? "bg-primary text-white" : "border hover:bg-primary"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">{tags.length}/3 tags</p>
          </div>
        )}

        {tipo === "DUVIDA" && (
          <div className="mb-4">
            <p className="text-xs text-gray-500">Título deve ter entre 8 e 120 caracteres</p>
          </div>
        )}

        {tipo === "HISTORIA" && (
          <div className="mb-4">
            <p className="text-xs text-gray-500">Conteúdo deve ter entre 20 e 1000 caracteres</p>
          </div>
        )}

        <div className="flex justify-end mt-6 gap-2">
          <button
            onClick={() => setAberto(false)}
            className="px-4 py-2 border rounded cancelar"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-primary text-white disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isMutating}
          >
            {isMutating ? "Publicando..." : "Publicar"}
          </button>
        </div>

        {erro && <p className="text-red-500 text-sm mt-2">{erro}</p>}
      </div>
    </div>
  );
}