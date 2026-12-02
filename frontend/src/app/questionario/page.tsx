"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { SkillHubLogo } from "@/components/brand/skillhub-logo";
import { ContentCard } from "@/components/ui/content-card";
import { CtaButton } from "@/components/ui/cta-button";
import { getApiErrorMessage } from "@/lib/api";
import {
  AREAS,
  ATENDIMENTO,
  chavePreferencias,
  ESPECIALIDADES_POR_AREA,
  getPreferencias,
  objetivosDoPerfil,
  salvarPreferencias,
  type MinhasPreferencias,
  type Preferencia,
} from "@/lib/preferencias";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types/user";

function Pergunta({ titulo, opcoes, marcadas, onToggle }: { titulo: string; opcoes: readonly string[]; marcadas: string[]; onToggle: (o: string) => void }) {
  return (
    <fieldset>
      <legend className="text-[15px] font-semibold text-foreground sm:text-[17px]">{titulo}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const ativa = marcadas.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={ativa}
              onClick={() => onToggle(o)}
              className={cn(
                "rounded-[8px] border px-3 py-2 font-secondary text-[13px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent",
                ativa ? "border-accent-soft-border bg-accent-soft text-accent-text" : "border-foreground/20 text-foreground-secondary hover:text-foreground"
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const alternar = (lista: string[], item: string) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);

function Formulario({ usuario, atual, respondido }: { usuario: User; atual: Preferencia | null; respondido: boolean }) {
  const router = useRouter();
  const { mutate } = useSWR<MinhasPreferencias>(chavePreferencias(usuario.id), null);
  const [areas, setAreas] = useState(atual?.areas ?? []);
  const [objetivos, setObjetivos] = useState(atual?.objetivos ?? []);
  const [especialidades, setEspecialidades] = useState(atual?.especialidades ?? []);
  const [atendimento, setAtendimento] = useState(atual?.atendimento ?? []);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const opcoesDeEspecialidade = areas.flatMap((a) => ESPECIALIDADES_POR_AREA[a] ?? []);
  const completo = areas.length > 0 && objetivos.length > 0 && atendimento.length > 0;

  async function enviar(dados: Parameters<typeof salvarPreferencias>[0]) {
    setErro(null);
    setSalvando(true);
    try {
      await mutate(await salvarPreferencias(dados), { revalidate: false });
      if (!("pulado" in dados)) toast.success("Preferências salvas");
      router.replace("/inicio");
    } catch (err) {
      setErro(getApiErrorMessage(err, "Não foi possível salvar."));
      setSalvando(false);
    }
  }

  return (
    <ContentCard className="flex w-full max-w-[640px] flex-col gap-7 p-5 sm:p-8">
      <header>
        <h1 className="text-[24px] font-bold text-foreground sm:text-[28px]">Conte do que você precisa</h1>
        <p className="mt-2 font-secondary text-[13px] text-muted-foreground sm:text-[14px]">
          Quatro perguntas rápidas para as recomendações começarem melhor. Dá para mudar depois em Configurações.
        </p>
      </header>

      <Pergunta
        titulo="Quais áreas despertam seu interesse?"
        opcoes={AREAS}
        marcadas={areas}
        onToggle={(a) => {
          const novas = alternar(areas, a);
          setAreas(novas);
          // tira as especialidades de uma área desmarcada
          setEspecialidades(especialidades.filter((e) => novas.some((x) => ESPECIALIDADES_POR_AREA[x]?.includes(e))));
        }}
      />
      <Pergunta titulo="O que você pretende fazer na plataforma?" opcoes={objetivosDoPerfil(usuario.perfil)} marcadas={objetivos} onToggle={(o) => setObjetivos(alternar(objetivos, o))} />
      {opcoesDeEspecialidade.length > 0 && (
        <Pergunta
          titulo={usuario.perfil === "Colaborador" ? "Em quais especialidades você atua ou quer atuar? (opcional)" : "Quais tipos de serviço você costuma procurar? (opcional)"}
          opcoes={opcoesDeEspecialidade}
          marcadas={especialidades}
          onToggle={(e) => setEspecialidades(alternar(especialidades, e))}
        />
      )}
      <Pergunta
        titulo="Existe alguma preferência importante?"
        opcoes={ATENDIMENTO}
        marcadas={atendimento}
        // "Sem preferência" não combina com as outras
        onToggle={(o) => setAtendimento(o === "Sem preferência" ? (atendimento.includes(o) ? [] : [o]) : alternar(atendimento.filter((x) => x !== "Sem preferência"), o))}
      />

      {erro && (
        <p role="alert" className="text-[13px] text-danger">
          {erro}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={salvando}
          onClick={() => (respondido ? router.replace("/configuracoes") : enviar({ pulado: true }))}
          className="rounded-[6px] px-4 py-2 font-secondary text-[13px] text-foreground-secondary transition-colors hover:bg-foreground/10 disabled:opacity-50"
        >
          {respondido ? "Voltar" : "Pular por agora"}
        </button>
        <CtaButton onClick={() => enviar({ areas, objetivos, especialidades, atendimento })} disabled={!completo || salvando} className="h-10 px-5">
          Salvar preferências
        </CtaButton>
      </div>
    </ContentCard>
  );
}

// Fora da área logada (sem sidebar), mas exige sessão e perfil completo. O (app)/layout manda para cá quem ainda não respondeu.
export default function QuestionarioPage() {
  const router = useRouter();
  const { status, user } = useAuthStore();
  const pronto = status === "authenticated" && !!user?.profileComplete;
  const { data, error } = useSWR(pronto ? chavePreferencias(user!.id) : null, getPreferencias, { revalidateOnFocus: false });

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (user && !user.profileComplete) router.replace("/cadastro?completar=1");
  }, [status, user, router]);

  let conteudo: ReactNode = <SkillHubLogo size={48} className="animate-pulse" />;
  if (error) conteudo = <p role="alert" className="font-secondary text-[14px] text-danger">Não foi possível carregar o questionário. Recarregue a página.</p>;
  else if (pronto && data) conteudo = <Formulario usuario={user!} atual={data.preferencia} respondido={data.respondido} />;

  return <main className="flex min-h-dvh w-full items-center justify-center bg-background px-4 py-8">{conteudo}</main>;
}
