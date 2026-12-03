-- CreateEnum
CREATE TYPE "RamoEmpresa" AS ENUM ('ALIMENTACAO', 'COMERCIO', 'SERVICOS', 'TECNOLOGIA', 'EDUCACAO', 'SAUDE', 'OUTRO');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "ramo" "RamoEmpresa",
ADD COLUMN     "sobre" TEXT;
