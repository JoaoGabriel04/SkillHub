# SkillHub: Fase 21, SkillMatch v1

Documento de instrução para o Claude Code. Segue o padrão de gate de aprovação: **nada é escrito, instalado ou migrado antes de o João Gabriel aprovar o plano de cada subfase.** Escrito em 01/12/2026 sobre a `main` em `8769df3`. Base de pesquisa: `SKILLHUB_DECISOES_SKILLMATCH_IMPACTSCORE.md` (raiz do repositório, **ainda não aprovado pelo orientador**) e o PDF (Seção 2 e Seção 4: SkillMatch v1 híbrido, precisão de 80% e latência de contratação abaixo de 48 horas).

## 1. Regras (valem para tudo)

Valem todas as regras da Seção 1 de `SKILLHUB_PRODUTOS_LOJA.md` e de `SKILLHUB_COMUNIDADE_INICIO.md` (gate com `docs/planos/PLANO_21X.md`, um PR por subfase, migrations só por `prisma migrate dev`, sem dependência nova, SWR, sem emojis, tokens de cor, padrão de módulo, privacidade, e2e 5 vezes seguidas, comparação byte a byte das telas que não mudam). Mais:

1. **Não inicie nada fora desta fase** (ImpactScore, painel de KPIs, filtragem colaborativa, geocodificação, notificações). Achados vão para o changelog.
2. **Pesquisa antes de código.** Cada decisão marcada como **[orientador]** na Seção 8 só vira código depois de a resposta existir. O plano de cada subfase diz qual decisão a destrava.
3. **Nenhum rótulo de "melhor" sem número por trás.** A tela diz *por que* algo foi recomendado ("mesma cidade", "combina com as suas habilidades"), nunca "o melhor para você".
4. O algoritmo é uma **função pura** (entra perfil e pedidos, sai lista com pontuação e motivos), sem acesso ao banco dentro dela, para ser testada sem HTTP.

## 2. Estado atual (verificado na `main` em `8769df3`)

- **Habilidades:** `User.competencias` é `String[]` de **texto livre** (as "Qualidades" do Perfil). `Servico` tem `categoria` (`EDUCACAO`, `TECNOLOGIA`, `DESIGN_ARTE`, `REPAROS`), título e descrição, mas **nenhuma habilidade exigida**.
- **Localização:** o `User` tem `cidade`, `bairro` e `cep`; não há latitude e longitude.
- **Fluxo de contratação:** o Colaborador se candidata, o autor aceita (`aceitoEm`), conclui (`concluidoEm`), e há a latência `aceitoEm - createdAt`, que alimenta o KPI.
- **O que não existe:** nenhum registro do que o sistema **mostra** a cada usuário (sem ele, não se calcula precisão nem se faz teste A/B), e nenhuma lista padronizada de habilidades.
- A branch `feat/painel-indicadores` (painel mínimo de indicadores, "Fase 22A", feito fora do plano) tem o painel onde o indicador "Precisão do SkillMatch" aparece como pendente. Ela é independente desta fase.

## 3. Divisão

| Subfase | Entrega | Migration | Destravada por |
|---|---|---|---|
| **21A** | Habilidades padronizadas por categoria no pedido e no perfil | Sim | D8 e D9 **[orientador, pergunta 5]** |
| **21B** | Registro do que foi recomendado e do que o usuário fez | Sim | Nada (serve a qualquer versão do algoritmo) |
| **21C** | O algoritmo v1 (conteúdo e localização), com versão e grupo A/B | Não | 21A e 21B mergeadas; D10 e D15 |
| **21D** | Telas: "Serviços recomendados", motivo, "Não é para mim" | Não | 21C |
| **21E** | Métricas por versão (script só de leitura) | Não | 21B e D12 **[orientador, pergunta 6]** |

**Ordem recomendada: 21B primeiro** (é neutra e começa a gerar série histórica), depois 21A, 21C, 21D e 21E. Se o orientador preferir texto livre no lugar da lista (pergunta 5), a 21A muda e o plano dela precisa ser refeito.

## 4. Fase 21A: habilidades padronizadas

- **Catálogo** em código (`backend/src/modules/habilidade/habilidades.map.ts`, **sem tabela**): para cada categoria de serviço, uma lista fixa de 10 a 15 habilidades com `id` estável (ex.: `edicao-de-video`) e rótulo. Sem "outra" como valor livre: um único `outra` por categoria, que **não conta para a similaridade**.
- `Servico.habilidades String[]` (até 5, valores do catálogo **da categoria do pedido**, validados no Zod) e `User.habilidades String[]` (até 10, do catálogo de qualquer categoria). Ambos aditivos, `@default([])`. As `competencias` de texto livre **continuam** como estão (exibição); não há migração automática delas.
- Telas: o formulário de publicar pedido ganha chips de habilidade conforme a categoria; "Qualidades" do Perfil ganha uma seção "Habilidades" com os chips do catálogo (o texto livre segue para o resto). Os pedidos já publicados ficam sem habilidades.
- `GET /habilidades` devolve o catálogo (para os chips), sem autenticação sensível mas com `authenticate` como o resto.

## 5. Fase 21B: registro das recomendações

Model `Recomendacao`: `id`, `usuarioId` (`Cascade`), `servicoId` (`SetNull`), `versao` (texto, ex.: `v1.0`), `grupo` (`CONTROLE` ou `V1`), `posicao` (Int), `pontuacao` (Float), `motivos` (lista de rótulos, ex.: `MESMA_CIDADE`), `mostradaEm`, `acao` (enum: `MOSTRADA`, `CLICOU`, `CANDIDATOU`, `ACEITA`, `NAO_E_PARA_MIM`), `acaoEm`, `@@unique([usuarioId, servicoId, versao])`. Sem nenhum dado pessoal além dos ids.

- Escrever uma recomendação já mostrada é `createMany` com `skipDuplicates`; as ações viram `updateMany` condicional e **só avançam** (nunca voltam de `CANDIDATOU` para `CLICOU`).
- `POST /recomendacoes/:id/clique` e `POST /recomendacoes/:id/descartar` (o "Não é para mim"); só o dono (403 para outro, 404 se não existir).
- A candidatura e o aceite **atualizam** a recomendação do par (usuário, serviço) se existir, dentro das transações que já existem em `candidatura` e `servico`. **Mudança mínima e coberta por teste:** nada do fluxo de créditos muda.
- Retenção: os registros ficam enquanto o usuário existir (`Cascade`); o pedido some e fica `servicoId` nulo.

## 6. Fase 21C: o algoritmo v1

**Candidatos:** pedidos `ABERTO`, de outro autor, ainda sem candidatura do usuário, sem prazo vencido, e que o usuário não descartou. Máximo de 50 candidatos por consulta; devolve os **10** melhores com pontuação maior que zero.

**Pontuação** (função pura, pesos em constantes nomeadas num arquivo de configuração, para os experimentos de ajuste da proposta):

```
pontuacao = 0.6 * conteudo + 0.4 * local
conteudo  = (habilidades do pedido que o usuário tem) / (habilidades do pedido)         se o pedido tem habilidades
          = 0.5 se o pedido não tem habilidades mas o usuário tem alguma na categoria   senão
          = 0   caso contrário
local     = 1.0 mesmo bairro e mesma cidade; 0.6 mesma cidade; 0 caso contrário
desempate = pedido mais recente primeiro
```

Cada item sai com `motivos` (`COMBINA_COM_SUAS_HABILIDADES`, `MESMA_CIDADE`, `MESMO_BAIRRO`) para a tela explicar. Pedido sem nenhum sinal (pontuação 0) **não é recomendado**: sem preencher a lista com "recentes" (isso contaminaria a medida de precisão). Com poucos usuários, a lista vazia é esperada e a tela mostra o estado vazio.

**Versões e grupos (D15):** `CONTROLE` é o baseline `v0` (pedidos abertos da mesma categoria em que o usuário tem habilidade, do mais recente ao mais antigo, ainda com registro). `V1` é a pontuação acima. O grupo é **determinístico por usuário**: `sha256(usuarioId)`, primeiro byte par para `V1`, ímpar para `CONTROLE`. Mudar pesos exige **nova versão** (`v1.1`), nunca editar a anterior.

**Prova:** `backend/scripts/verificar-skillmatch.ts`, no padrão de `verificar-taxa.ts` (chama a função e os services direto, imprime JSON, apaga o que criou, `e2e.*`), com casos de ordenação, filtros, empate, estabilidade do grupo e "mudar o peso não muda a versão antiga".

## 7. Fases 21D e 21E

- **21D, telas:** linha "Serviços recomendados para você" no Início e em Serviços, **só para Colaborador**. O card mostra os motivos e o botão "Não é para mim" (dispensa e some). Clicar registra o clique. Sem habilidades no perfil, a linha vira um convite a completá-las. O desenho existente de `ServicoCard` e `ScrollRow` é reaproveitado.
- **21E, métricas:** `backend/scripts/skillmatch-metricas.ts`, só leitura, por versão e grupo: recomendações mostradas, cliques, candidaturas, aceitas, descartes e **latência média de contratação** (`aceitoEm - createdAt`). Reporta as **duas** fórmulas candidatas de precisão, sem escolher uma até a resposta do orientador: **(a) implícita** = mostradas com candidatura ou aceite ÷ mostradas; **(b) explícita** = mostradas não descartadas ÷ mostradas avaliadas pelo usuário (clicou ou descartou). Sem mostrar nada pessoal, só contagens.

## 8. Decisões em aberto (recomendação em negrito)

| # | Decisão | Recomendação |
|---|---|---|
| D8 **[orientador]** | Vocabulário de habilidades | **Lista padronizada por categoria**, com "outra" que não pesa |
| D9 | Habilidades no pedido | **O autor escolhe do catálogo** ao publicar |
| D10 | Geofencing | **Cidade e bairro na v1**; distância por CEP só numa v1.1 com orçamento de geocodificação |
| D11 | Colaborativo | **v2** (a partida a frio o torna inútil no piloto) |
| D12 **[orientador]** | O que é "recomendação relevante" | **Os dois sinais** (implícito e explícito), como na 21E |
| D13 | Registro do que foi mostrado | **Sim** (21B) |
| D14 | Onde aparece | **Talento primeiro** (Início e Serviços). Recomendar candidatos ao autor é uma fase futura |
| D15 | Grupos A/B | **Determinístico por usuário** (hash do id) |
| D16 | Dados antigos | **Sem preenchimento automático** de habilidades nos pedidos antigos |
| D17 | Tamanho mínimo da amostra | **[orientador, pergunta 10]**; a 21E só reporta contagens até essa referência existir |

## 9. Testes e2e obrigatórios

- **21A:** o catálogo; habilidade fora da categoria ou repetida (400); mais de 5 no pedido e mais de 10 no perfil (400); pedidos antigos continuam com lista vazia; as telas de chips.
- **21B:** criar as recomendações sem duplicar (`skipDuplicates`); ações só avançam; dono 403 e 404; candidatar e aceitar atualizam a recomendação sem mexer nos créditos (**conservação de saldos mais reservas continua passando**); excluir a conta do usuário apaga as linhas; o serviço apagado deixa `servicoId` nulo.
- **21C:** o script de verificação (ordenação, filtros, grupo estável, versionamento) e as respostas da API sem dados pessoais.
- **21D:** a linha aparece só para Colaborador, com e sem habilidades, "Não é para mim" some o item e registra, o clique registra.
- **21E:** o script roda sem alterar nada (contagens antes e depois iguais) e não imprime e-mail nem nome.
- Os testes existentes não mudam de resultado; relate o total antes e depois.

## 10. Fora de escopo

ImpactScore, painel de KPIs (Fase 22), filtragem colaborativa, geocodificação e distância em quilômetros, análise de sentimento e PLN, notificações, recomendar candidatos ao autor, e qualquer cobrança.

## 11. Entrega esperada, por subfase

1. `docs/planos/PLANO_21X.md` e pausa para aprovação.
2. Implementação, e2e, verificação visual e changelog.
3. PR com resumo, validadores, total de testes antes e depois (5 rodadas seguidas), capturas a 375 e 1440 px nos dois temas e "Achados fora de escopo".
