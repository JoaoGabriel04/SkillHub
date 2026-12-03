-- CreateEnum
CREATE TYPE "EtapaTalento" AS ENUM ('INTERESSE', 'CONVERSANDO', 'CONTRATADO', 'DESCARTADO');

-- CreateTable
CREATE TABLE "TalentoSalvo" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "talentoId" TEXT NOT NULL,
    "etapa" "EtapaTalento" NOT NULL DEFAULT 'INTERESSE',
    "nota" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TalentoSalvo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TalentoSalvo_talentoId_idx" ON "TalentoSalvo"("talentoId");

-- CreateIndex
CREATE UNIQUE INDEX "TalentoSalvo_empresaId_talentoId_key" ON "TalentoSalvo"("empresaId", "talentoId");

-- AddForeignKey
ALTER TABLE "TalentoSalvo" ADD CONSTRAINT "TalentoSalvo_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TalentoSalvo" ADD CONSTRAINT "TalentoSalvo_talentoId_fkey" FOREIGN KEY ("talentoId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
