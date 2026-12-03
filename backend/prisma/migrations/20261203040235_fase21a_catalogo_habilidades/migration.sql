-- CreateEnum
CREATE TYPE "TipoHabilidade" AS ENUM ('TECNICA', 'COMPORTAMENTAL');

-- CreateTable
CREATE TABLE "Habilidade" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoHabilidade" NOT NULL,
    "categoria" "CategoriaServico",
    "area" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Habilidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HabilidadeSinonimo" (
    "id" TEXT NOT NULL,
    "habilidadeId" TEXT NOT NULL,
    "termo" TEXT NOT NULL,

    CONSTRAINT "HabilidadeSinonimo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerfilHabilidade" (
    "userId" TEXT NOT NULL,
    "habilidadeId" TEXT NOT NULL,
    "nivel" INTEGER NOT NULL,
    "anos" INTEGER,
    "verificacao" TEXT NOT NULL DEFAULT 'AUTODECLARADA',

    CONSTRAINT "PerfilHabilidade_pkey" PRIMARY KEY ("userId","habilidadeId")
);

-- CreateTable
CREATE TABLE "PedidoHabilidade" (
    "servicoId" TEXT NOT NULL,
    "habilidadeId" TEXT NOT NULL,
    "obrigatoria" BOOLEAN NOT NULL DEFAULT false,
    "nivelMinimo" INTEGER,

    CONSTRAINT "PedidoHabilidade_pkey" PRIMARY KEY ("servicoId","habilidadeId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Habilidade_nome_key" ON "Habilidade"("nome");

-- CreateIndex
CREATE INDEX "Habilidade_ativa_categoria_idx" ON "Habilidade"("ativa", "categoria");

-- CreateIndex
CREATE UNIQUE INDEX "HabilidadeSinonimo_termo_key" ON "HabilidadeSinonimo"("termo");

-- CreateIndex
CREATE INDEX "PerfilHabilidade_habilidadeId_idx" ON "PerfilHabilidade"("habilidadeId");

-- CreateIndex
CREATE INDEX "PedidoHabilidade_habilidadeId_idx" ON "PedidoHabilidade"("habilidadeId");

-- AddForeignKey
ALTER TABLE "HabilidadeSinonimo" ADD CONSTRAINT "HabilidadeSinonimo_habilidadeId_fkey" FOREIGN KEY ("habilidadeId") REFERENCES "Habilidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerfilHabilidade" ADD CONSTRAINT "PerfilHabilidade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerfilHabilidade" ADD CONSTRAINT "PerfilHabilidade_habilidadeId_fkey" FOREIGN KEY ("habilidadeId") REFERENCES "Habilidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoHabilidade" ADD CONSTRAINT "PedidoHabilidade_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoHabilidade" ADD CONSTRAINT "PedidoHabilidade_habilidadeId_fkey" FOREIGN KEY ("habilidadeId") REFERENCES "Habilidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;
