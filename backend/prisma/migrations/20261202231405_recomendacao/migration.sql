-- CreateTable
CREATE TABLE "Recomendacao" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "servicoId" TEXT,
    "versao" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "posicao" INTEGER NOT NULL,
    "motivo" TEXT NOT NULL,
    "mostradaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clicadaEm" TIMESTAMP(3),
    "candidatouEm" TIMESTAMP(3),
    "aceitaEm" TIMESTAMP(3),
    "descartadaEm" TIMESTAMP(3),

    CONSTRAINT "Recomendacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Recomendacao_versao_mostradaEm_idx" ON "Recomendacao"("versao", "mostradaEm");

-- CreateIndex
CREATE INDEX "Recomendacao_servicoId_idx" ON "Recomendacao"("servicoId");

-- CreateIndex
CREATE UNIQUE INDEX "Recomendacao_userId_servicoId_versao_key" ON "Recomendacao"("userId", "servicoId", "versao");

-- AddForeignKey
ALTER TABLE "Recomendacao" ADD CONSTRAINT "Recomendacao_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recomendacao" ADD CONSTRAINT "Recomendacao_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE SET NULL ON UPDATE CASCADE;
