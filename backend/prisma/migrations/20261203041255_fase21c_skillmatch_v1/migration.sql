-- AlterTable
ALTER TABLE "Recomendacao" ADD COLUMN     "componentes" JSONB,
ADD COLUMN     "motivos" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "pontuacao" DOUBLE PRECISION,
ADD COLUMN     "utilEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ParticipacaoSkillMatch" (
    "userId" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParticipacaoSkillMatch_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "SugestaoTalento" (
    "id" TEXT NOT NULL,
    "servicoId" TEXT,
    "talentoId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "versao" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "posicao" INTEGER NOT NULL,
    "motivos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pontuacao" DOUBLE PRECISION,
    "componentes" JSONB,
    "mostradaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clicadaEm" TIMESTAMP(3),
    "convidadaEm" TIMESTAMP(3),
    "dispensadaEm" TIMESTAMP(3),
    "utilEm" TIMESTAMP(3),
    "candidatouEm" TIMESTAMP(3),
    "aceitaEm" TIMESTAMP(3),

    CONSTRAINT "SugestaoTalento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SugestaoTalento_talentoId_convidadaEm_idx" ON "SugestaoTalento"("talentoId", "convidadaEm");

-- CreateIndex
CREATE INDEX "SugestaoTalento_clienteId_idx" ON "SugestaoTalento"("clienteId");

-- CreateIndex
CREATE INDEX "SugestaoTalento_versao_mostradaEm_idx" ON "SugestaoTalento"("versao", "mostradaEm");

-- CreateIndex
CREATE UNIQUE INDEX "SugestaoTalento_servicoId_talentoId_versao_key" ON "SugestaoTalento"("servicoId", "talentoId", "versao");

-- AddForeignKey
ALTER TABLE "ParticipacaoSkillMatch" ADD CONSTRAINT "ParticipacaoSkillMatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SugestaoTalento" ADD CONSTRAINT "SugestaoTalento_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SugestaoTalento" ADD CONSTRAINT "SugestaoTalento_talentoId_fkey" FOREIGN KEY ("talentoId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SugestaoTalento" ADD CONSTRAINT "SugestaoTalento_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
