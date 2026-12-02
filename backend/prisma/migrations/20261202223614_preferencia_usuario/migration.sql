-- CreateTable
CREATE TABLE "PreferenciaUsuario" (
    "userId" TEXT NOT NULL,
    "pulado" BOOLEAN NOT NULL DEFAULT false,
    "areas" TEXT[],
    "objetivos" TEXT[],
    "especialidades" TEXT[],
    "atendimento" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreferenciaUsuario_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "PreferenciaUsuario" ADD CONSTRAINT "PreferenciaUsuario_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
