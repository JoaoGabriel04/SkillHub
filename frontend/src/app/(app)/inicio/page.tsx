import { BuscaGlobal } from "./busca-global";
import { Colaboradores } from "./colaboradores";
import { Eventos } from "./eventos";
import { ParaVoce } from "./para-voce";
import { ProdutosRelevantes } from "./produtos-relevantes";
import { ServicosRecentes } from "./servicos-recentes";

// designs/New Início.png — medidas do mockup mobile (440px); a partir de sm o texto e os cards
// crescem (os carrosséis continuam carrossel). A partir de xl, o layout de designs/New Início - Desktop.png
// (Fase 16.2): busca no topo, eventos na largura toda e duas colunas (colaboradores e 2 serviços à
// esquerda, 2 produtos numa coluna de 380px à direita). Só classes xl: no mesmo markup, sem duplicar a árvore.
export default function InicioPage() {
  return (
    <main className="pb-4">
      <section className="mt-[53px] sm:mt-14 xl:mt-0 xl:flex xl:items-start xl:justify-between xl:gap-8">
        <div>
          <p className="text-[20px] text-foreground-secondary sm:text-[24px] lg:text-[28px]">Seja Bem Vindo ao</p>
          <h1 data-scramble className="text-[32px] leading-[1.1] font-bold text-foreground-secondary sm:text-[40px] lg:text-[46px]">SkillHub</h1>
        </div>
        <BuscaGlobal className="xl:mt-[14px]" />
      </section>

      <Eventos />

      {/* xl: duas colunas. Esquerda: colaboradores e serviços; direita (380px): produtos */}
      <div className="xl:mt-8 xl:grid xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-x-8">
        <Colaboradores />

        <ServicosRecentes />

        <ProdutosRelevantes />
      </div>

      {/* Fase 21B: só para Colaborador; fora da grade para não mexer no layout das duas colunas */}
      <ParaVoce />
    </main>
  );
}
