"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera, faCircleNotch } from "@fortawesome/free-solid-svg-icons";
import { Avatar } from "@/components/app/avatar";
import { Colmeia } from "@/components/app/colmeia";
import { EditNomeDialog } from "@/components/app/perfil/edit-nome-dialog";
import { CtaButton } from "@/components/ui/cta-button";
import { api, getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types/user";

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 5;

// Capa do perfil: colmeia, foto num hexágono com o botão de câmera, nome, tipo de conta e "Editar perfil".
export function ProfileHero({ user }: { user: User }) {
  const setUser = useAuthStore((s) => s.setUser);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return setError("Use uma imagem JPEG, PNG ou WEBP.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`A imagem deve ter até ${MAX_MB}MB.`);

    setError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("avatar", file);
      const { data } = await api.post<{ user: User }>("/user/avatar", body);
      setUser(data.user);
    } catch (err) {
      setError(getApiErrorMessage(err, "Não foi possível enviar a foto."));
    } finally {
      setUploading(false);
    }
  }

  const onde = [user.bairro, user.cidade].filter(Boolean).join(", ");

  return (
    <section className="capa cantos relative mt-4 flex-col gap-5 px-5 py-6 text-center sm:mt-6 sm:flex-row sm:px-7 sm:text-left">
      <div className="capa-fundo">
        <Colmeia semente={47} />
      </div>
      <div className="relative shrink-0">
        <div className="hexa grad-hexa p-[5px]">
          <Avatar nome={user.fullName} src={user.urlPhoto} size={112} />
        </div>
        {uploading && (
          <div className="hexa absolute inset-0 flex items-center justify-center bg-background/55">
            <FontAwesomeIcon icon={faCircleNotch} spin className="text-[28px] text-foreground" />
          </div>
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          aria-label="Trocar foto de perfil"
          className="hexa absolute right-0 bottom-1 flex h-[40px] w-[35px] items-center justify-center bg-accent text-accent-foreground transition-transform hover:scale-110 disabled:opacity-70"
        >
          <FontAwesomeIcon icon={faCamera} className="text-[15px]" />
        </button>
        <input ref={fileRef} type="file" accept={AVATAR_TYPES.join(",")} onChange={handleAvatar} className="hidden" />
      </div>

      <div className="relative flex min-w-0 flex-col items-center gap-2 sm:items-start">
        <h1 data-scramble className="titulo-capa max-w-full break-words">
          {user.fullName}
        </h1>
        <p className="flex flex-wrap justify-center gap-x-2 text-[17px] text-foreground-secondary">
          <span>{user.perfil}</span>
          {onde && <span>· {onde}</span>}
        </p>
        <CtaButton onClick={() => setEditOpen(true)} aria-label="Editar dados pessoais">
          Editar perfil
        </CtaButton>
        {error && (
          <p role="alert" className="text-[16px] text-danger">
            {error}
          </p>
        )}
      </div>
      {/* montado só enquanto aberto: o formulário sempre começa dos dados atuais */}
      {editOpen && <EditNomeDialog user={user} open onOpenChange={setEditOpen} />}
    </section>
  );
}
