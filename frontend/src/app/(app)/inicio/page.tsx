import { Colaboradores } from "./colaboradores";
import { Eventos } from "./eventos";
import { ParaVoce } from "./para-voce";
import { ProdutosRelevantes } from "./produtos-relevantes";
import { Saudacao } from "./saudacao";
import { ServicosRecentes } from "./servicos-recentes";

// designs "Trilho": capa de boas-vindas com os seus números; à esquerda o que é para você, os pedidos e os
// produtos; à direita (a partir de xl) o próximo evento e os colaboradores recentes.
export default function InicioPage() {
  return (
    <main className="pb-4">
      <Saudacao />
      <div className="mt-6 grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_312px]">
        <div className="flex min-w-0 flex-col gap-7">
          <ParaVoce />
          <ServicosRecentes />
          <ProdutosRelevantes />
        </div>
        <aside className="flex min-w-0 flex-col gap-7">
          <Eventos />
          <Colaboradores />
        </aside>
      </div>
    </main>
  );
}
