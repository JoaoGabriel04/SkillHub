import type { RamoEmpresa } from "@/types/user";

// Ramos da Empresa (Fase 20A): o valor da API e o rótulo da tela
export const RAMOS: { valor: RamoEmpresa; rotulo: string }[] = [
  { valor: "ALIMENTACAO", rotulo: "Alimentação" },
  { valor: "COMERCIO", rotulo: "Comércio" },
  { valor: "SERVICOS", rotulo: "Serviços" },
  { valor: "TECNOLOGIA", rotulo: "Tecnologia" },
  { valor: "EDUCACAO", rotulo: "Educação" },
  { valor: "SAUDE", rotulo: "Saúde" },
  { valor: "OUTRO", rotulo: "Outro" },
];

export const rotuloDoRamo = (ramo: RamoEmpresa | null) => RAMOS.find((r) => r.valor === ramo)?.rotulo ?? null;
