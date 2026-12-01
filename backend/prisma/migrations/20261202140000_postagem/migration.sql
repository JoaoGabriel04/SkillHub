CREATE TYPE "TipoPostagem" AS ENUM ('FEED', 'DUVIDA', 'EVENTO', 'HISTORIA');
CREATE TYPE "TagComunica" AS ENUM ('DOACOES', 'EMPREGOS', 'EVENTOS', 'MINI_CURSOS');

-- CreateTable
CREATE TABLE "Postagem" (
    "id" TEXT NOT NULL,
    "tipo" "TipoPostagem" NOT NULL,
    "titulo" TEXT,
    "conteudo" TEXT NOT NULL,
    "tags" "TagComunica"[],
    "dataEvento" TIMESTAMP(3),
    "autorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Postagem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Postagem_autorId_idx" ON "Postagem"("autorId");

-- CreateIndex
CREATE INDEX "Postagem_tipo_createdAt_idx" ON "Postagem"("tipo", "createdAt");