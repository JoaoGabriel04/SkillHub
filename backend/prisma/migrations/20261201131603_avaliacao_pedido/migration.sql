/*
  Warnings:

  - A unique constraint covering the columns `[pedidoId,avaliadorId]` on the table `Avaliacao` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Avaliacao" ADD COLUMN     "notaComportamental" INTEGER,
ADD COLUMN     "notaTecnica" INTEGER,
ADD COLUMN     "pedidoId" TEXT;

-- CreateIndex
CREATE INDEX "Avaliacao_pedidoId_idx" ON "Avaliacao"("pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "Avaliacao_pedidoId_avaliadorId_key" ON "Avaliacao"("pedidoId", "avaliadorId");

-- AddForeignKey
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "PedidoProduto"("id") ON DELETE SET NULL ON UPDATE CASCADE;
