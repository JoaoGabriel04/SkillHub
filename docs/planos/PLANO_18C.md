# Plano da subfase 18C: avaliações do pedido, exclusão de conta e fechamento

> Segue `docs/especificacoes/SKILLHUB_PRODUTOS_LOJA.md` (Seções 1, 6, 7 e 8), o `PLANO_18B.md` e o padrão da 17D.
> **Status: aprovado pelo João Gabriel em 01/12/2026**, com as recomendações D1 a D5 da Seção 7 (D1 = opção B, duas dimensões aditivas).
> Implementado na `feat/avaliacao-pedidos`. O registro, com o que mudou em relação ao plano, está no `CHANGELOG_MIGRACAO.md`.
> Desvio: o plano previa o `check:estoque` cobrir `prisma/seed.ts`; o seed faz `produto.upsert` (dados de exemplo), então ele entrou na lista de exceções, com a justificativa no script.

## 0. Estado real do repositório (conferido em 01/12/2026)

- **Base:** `origin/main` em `5358af1`, o merge do PR #19 (a 18B). A 18B está **mergeada**; o briefing e o deck de 02/12 ainda diziam "aguardando merge".
- **Último total do e2e:** 346/346, em 5 rodadas seguidas (18B).
- **O que a 18C encontra pronto:**
  - `Avaliacao` (17D) com `servicoId` e `avaliadorId` opcionais (`SetNull`), `@@unique([servicoId, avaliadorId])` e a média calculada por consulta (`avaliacao.repository.agregado`, por `avaliadoId`).
  - `PedidoProduto` com `compradorId` e `vendedorId` opcionais (`SetNull`), `concluidoEm` e `STATUS_ABERTOS = AGUARDANDO_ENVIO, ENVIADO`.
  - Exclusão de conta que já dá 409 com **serviço** `EM_ANDAMENTO` (`servicoService.temPedidoEmAndamento`), mas não olha pedido de produto.
- **Diferenças em relação ao documento e ao briefing:**
  1. **`lib/mock/pessoas.ts` não está sem uso.** O `lib/mock/comunidade.ts` importa `PESSOAS` e `AutorResumo` dele, e a Comunidade só vira real na Fase 19. O changelog da 18B diz "ficou sem uso" e o briefing manda remover; nenhum dos dois confere com o código. **A 18C não apaga o arquivo.** Em `lib/mock/produtos.ts` só restam os dois banners de Destaques, que o documento manda manter até a Fase 19. Resultado provável da "limpeza do mock": ajustar comentários desatualizados e nada mais. Confirmo com um `grep` na implementação.
  2. **`check:estoque` não pode ser um espelho do `check:creditos`.** A palavra `estoque` aparece legitimamente em schemas, serviços e respostas; o que precisa ser vigiado é a **escrita** no model `Produto`. O desenho está na Seção 3.4.
  3. **O working tree tem trabalho fora desta fase:** arquivos novos e alterados da "Fase 22A" (painel de indicadores: `backend/src/modules/indicador/`, `configs/indicadores.ts`, `scripts/demo-dados.ts`, `scripts/verificar-indicadores.ts`, a página `/indicadores`, o item na `sidebar.tsx` e um bloco no `e2e/fluxos.mjs`). Eles foram escritos antes de este plano existir e **violam a regra 3 do documento** ("não inicie nada fora desta fase"). Passam `tsc`, `eslint`, `check:cores`, `check:contrast` e `check:creditos`, mas o e2e deles **nunca rodou**. A Decisão D4 trata de separá-los.

## 1. Decisão de pesquisa que bloqueia o banco: a nota continua única?

O PDF (Seção 6) define o ImpactScore como a agregação de avaliações **técnicas**, **comportamentais** e do **volume** de interações. O documento de decisões ainda não aprovado propôs outras três dimensões (qualidade, confiabilidade, agilidade). Hoje a nota é uma só, de 1 a 5, e a 18C é a **última** fase que coleta avaliações antes do piloto.

| Opção | O que muda | Custo | Risco |
|---|---|---|---|
| **A. Nota única** (o que o documento da 18C descreve) | Nada além do `pedidoId`. | Menor. | Avaliações coletadas sem dimensões não podem ser reconstruídas. Enquanto não houver usuário real, o dano é zero; depois do piloto começar, é permanente. Voltar depois obriga a mexer nos formulários de serviço e de pedido e a tratar dados antigos. |
| **B. Duas dimensões, aditivas** (recomendada) | `Avaliacao` ganha `notaTecnica` e `notaComportamental`, **ambas opcionais** (1 a 5). A coluna `nota` continua e vira o **resumo geral** (média arredondada das notas dadas, calculada no servidor), então a média do Perfil e a 17D seguem iguais. Quem avalia o **talento ou vendedor** dá as duas; quem avalia o **cliente ou comprador** dá só a comportamental. Linhas antigas ficam só com `nota`. O volume não precisa de pergunta: sai da contagem de transações. | Média: uma migration aditiva, o `avaliar` e o formulário passam a aceitar duas notas, nos pedidos **e** nos serviços (para não haver dois padrões). | Se o orientador escolher outras dimensões, renomear duas colunas ainda é barato, porque não há dado real. Mas é trabalho a mais na 18C que ele pode desfazer. |

**Recomendação: B**, com a ressalva de que a **resposta do orientador (pergunta 1) ainda não existe**. A alternativa honesta é A agora e uma fase própria para as dimensões depois da resposta, aceitando que isso só é barato enquanto o piloto não começou. **Sem a sua escolha entre A e B eu não crio a migration.** O restante do plano vale para as duas.

## 2. Escopo (o que a 18C entrega)

1. Avaliações do pedido de produto, nas duas pontas, reaproveitando o model e o service da 17D.
2. Bloqueio da exclusão de conta com pedido de produto em aberto.
3. `check:estoque`.
4. Limpeza do mock (Seção 0, item 1: provavelmente só comentários).
5. Testes e2e, verificações, changelog e atualização do roadmap em `SKILLHUB_SIDEBAR_E_DOMINIO.md`.

Fora de escopo (Seção 6 do documento e Seção 8): devolução e disputa, chat, notificações, qualquer lógica de SkillMatch ou ImpactScore, e mexer em créditos.

## 3. Desenho

### 3.1 Banco (uma migration, só por `prisma migrate dev`)

- `Avaliacao.pedidoId String?` com relação a `PedidoProduto` (`onDelete: SetNull`), `@@unique([pedidoId, avaliadorId])` e `@@index([pedidoId])`. `PedidoProduto` ganha `avaliacoes Avaliacao[]`.
- Com a Opção B: `notaTecnica Int?` e `notaComportamental Int?`.
- **A ambiguidade pedida pelo documento:** `servicoId` e `pedidoId` ficam ambos nulos quando a origem some (os dois são `SetNull`). Isso é um estado válido e já existente (origem removida). O que **nunca** pode acontecer é os dois preenchidos. Como migration à mão é proibida, a regra fica no `avaliacao.service`: cada `INSERT` define exatamente uma origem. O e2e confere com SQL que nenhuma linha tem os dois.
- Os índices únicos tratam `NULL` como distinto no PostgreSQL: duas avaliações de origem removida do mesmo avaliador continuam permitidas, como já é com `servicoId` hoje.

### 3.2 API

- `POST /pedidos/:id/avaliacoes` e `GET /pedidos/:id/avaliacoes`, na mesma rota de pedidos, com `authenticate`.
- Regras (espelham a 17D): 404 para id inválido ou inexistente; 403 para quem não é parte; **409** se o pedido não está `CONCLUIDO`; o **avaliado sai do pedido**, nunca do corpo; 409 "A outra parte não está mais no SkillHub" se ela excluiu a conta; **409 "Você já avaliou este pedido"** pela violação do índice único (isso também resolve duas avaliações simultâneas).
- **Pedido cancelado não se avalia** (409). A avaliação é das **pessoas**, nas duas pontas, não do produto (Decisão 6 do documento).
- `avaliacao.service` ganha uma função interna por origem (serviço ou pedido) e **uma só** de criação, para não duplicar a regra do P2002 e do `toAvaliacaoResposta`. A resposta ganha `pedido: { id, rotulo } | null` ao lado do `servico`, com o mesmo rótulo do extrato ("Pedido: nome do primeiro item (+N)").
- **Média e lista do Perfil:** `agregado` e `listarRecebidas` já filtram por `avaliadoId`, então `GET /usuarios/:id/avaliacoes` e o resumo contam as **duas origens** sem mudança de consulta. O que muda é a resposta, que passa a incluir o `pedido`. O campo `colaboracoes` do resumo continua contando só serviços concluídos (Decisão D2).
- **`avaliacaoPendente`** em `GET /pedidos/compras`, `/vendas` e no detalhe: `status === CONCLUIDO`, outra parte ainda existe e **eu** ainda não avaliei. Sai de um `include` filtrado por `avaliadorId`, sem consulta extra por pedido.

### 3.3 Exclusão de conta

- `user.service.deleteAccount` passa a checar também `pedidoService.temPedidoAberto(userId)` (conta `PedidoProduto` `AGUARDANDO_ENVIO` ou `ENVIADO` em que a pessoa é comprador **ou** vendedor), depois da senha, como já é com serviço, e antes de qualquer apagamento. O `pedido.repository` continua sendo o único módulo que lê esses pedidos para essa regra; o `user.service` só chama o service.
- Resposta: o mesmo 409 e a mesma mensagem de hoje (Decisão D3).
- Pedidos **concluídos ou cancelados** ficam (`SetNull`), como hoje.
- **Efeito sobre a 18B:** a exceção D5 (vendedor exclui a conta com pedido `ENVIADO`, e o comprador pode cancelar) deixa de ser alcançável pela aplicação. Eu **mantenho o código** como defesa (uma exclusão feita por SQL ou por script ainda não pode prender créditos) e os testes 51 a 53 da 18B passam a cobrir esse caminho **apagando o vendedor por SQL**; o caminho de uso normal ganha o teste do 409.

### 3.4 `check:estoque`

- `backend/scripts/check-estoque.mjs`, no mesmo formato do `check-creditos.mjs` (sai com código 1 e lista `arquivo:linha`). Vigia **escritas**, não menções: qualquer chamada `.produto.create`, `.update`, `.updateMany`, `.upsert`, `.createMany`, `.delete` ou `.deleteMany`, escritas aninhadas a partir de `User` (`produtosVendidos: { create ... }`) e SQL cru que cite a tabela `"Produto"`, fora de `src/modules/produto/produto.repository.ts`.
- Cobre `src/`, `prisma/seed.ts` e `scripts/`. **Lista de exceções explícita e justificada:** `scripts/verificar-taxa.ts` cria produtos de teste (`create`) e só isso. Qualquer outra entrada nova precisa de justificativa no próprio script.
- **Prova de que pega:** o plano de teste insere uma violação temporária (um `prisma.produto.update` num arquivo de serviço), confirma que o script reprova e a remove. O resultado entra no changelog.
- Entra no `package.json` como `check:estoque` e nas verificações obrigatórias desta fase em diante.

### 3.5 Frontend

- **Componente compartilhado `SecaoAvaliacao`**, extraído do `servico-detalhe-dialog.tsx` (hoje definido dentro dele) para `components/app/secao-avaliacao.tsx`, recebendo a origem (serviço ou pedido). O diálogo de serviço passa a usá-lo e o `pedido-detalhe-dialog.tsx` também. Como isso toca a tela de serviço concluído, ela entra na **comparação byte a byte** (375 e 1440 px, claro e escuro): a avaliação de um serviço tem que ficar idêntica.
- `lib/avaliacoes.ts`: `avaliarPedido`, `getAvaliacoesDoPedido` e a chave SWR. Depois de avaliar, `mutate` na chave do pedido e na lista de compras e vendas.
- `PedidoCard` mostra **"Não avaliado"** quando `avaliacaoPendente`, como o `ServicoCard`; `types/pedido.ts` ganha o campo.
- A lista de avaliações do Perfil mostra o rótulo do pedido quando a origem é um pedido (hoje só mostra o título do serviço). O arquivo exato é localizado na implementação.
- Opção B: o seletor passa a ter duas linhas de estrelas ("Técnica" e "Comportamental", só a segunda quando se avalia cliente ou comprador) e a leitura mostra as duas. Sem texto novo fora dos rótulos, sem emojis, só tokens de cor.

### 3.6 Limpeza e documentação

- `lib/mock/produtos.ts`: atualizar o comentário do topo (a limpeza que ele promete para a 18C) e manter os banners.
- `lib/mock/pessoas.ts`: fica; o comentário deixa claro que só a Comunidade mock o usa até a Fase 19.
- `docs/CHANGELOG_MIGRACAO.md` no padrão (Contexto, Decisões, Arquivos, Validação, Achados fora de escopo), registrando o erro do changelog da 18B sobre o `pessoas.ts`. Atualizar o roadmap em `SKILLHUB_SIDEBAR_E_DOMINIO.md` (Seção 0.1).

## 4. Testes e2e (equivalentes aos da 17D, mais a exclusão de conta)

**API (avaliação do pedido):**
- Comprador e vendedor avaliam depois de `CONCLUIDO`, cada um uma vez; o avaliado sempre vem do pedido.
- Repetição dá 409; duas avaliações **simultâneas** do mesmo avaliador resultam em um 201 e um 409.
- Pedido `AGUARDANDO_ENVIO`, `ENVIADO` e `CANCELADO` dão 409; terceiros dão 403; id inválido e inexistente dão 404; sem token, 401.
- Validação: nota 0, 6, decimal e ausente; comentário de 501 caracteres; comentário vazio vira `null`.
- Avaliado que excluiu a conta: 409. Avaliador que excluiu a conta: a avaliação sobrevive e aparece como "Usuário removido".
- A média e o total do Perfil, **conferidos contra SQL**, somando as duas origens; `colaboracoes` inalterado.
- Nenhuma linha de `Avaliacao` com `servicoId` e `pedidoId` preenchidos, por SQL.
- `avaliacaoPendente` vira falso depois de avaliar, só para quem avaliou.
- Privacidade: a resposta não traz telefone, e-mail, documento nem endereço (o mesmo `semDadosPessoais` das outras suítes).

**Exclusão de conta:**
- Comprador e vendedor com pedido `AGUARDANDO_ENVIO` e `ENVIADO` recebem 409 e continuam na plataforma (com a senha certa, depois da senha).
- Depois de concluir ou cancelar, a exclusão funciona; os pedidos ficam com a parte `null`.
- Os testes 51 a 53 da 18B adaptados (Seção 3.3).

**`check:estoque`:** roda limpo, e o teste da violação temporária reprova.

**Telas:** pedido concluído mostra o formulário, envia, mostra "Sua avaliação"; o card mostra "Não avaliado" e depois some; o Perfil lista a avaliação do pedido; a avaliação do serviço continua igual.

**Verificações obrigatórias (regra 11):** `prisma migrate status`, `tsc` (front e back), `eslint`, `next build`, `check:cores`, `check:contrast`, `check:creditos`, `check:estoque` e `./e2e/run.sh` **5 vezes seguidas** sem falha, com o total antes (346) e depois. Telas que não deveriam mudar, idênticas byte a byte.

## 5. Riscos

| # | Risco | Tratamento |
|---|---|---|
| R1 | A extração do `SecaoAvaliacao` muda a tela de serviço sem querer. | Comparação byte a byte antes e depois; o e2e da 17D continua cobrindo. |
| R2 | Mudar a exclusão de conta quebra testes da 18B. | Eles são adaptados de forma explícita (Seção 3.3) e listados no changelog. |
| R3 | O `check:estoque` dá falso positivo ou falso negativo. | Lista de exceções explícita e o teste da violação temporária. |
| R4 | A migration nasce com dono `root` e trava a troca de branch (já aconteceu na 18A e na 18B). | `sudo chown -R $USER backend/prisma/migrations` antes de trocar de branch. |
| R5 | A escolha das dimensões (D1) muda depois da resposta do orientador. | Opção B é aditiva e sem dado real; renomear colunas é barato nesta fase. |

## 6. Ordem de trabalho e commits

Uma branch própria a partir da `main` atualizada e **um PR** (regra 2). Commits pequenos:
1. (Depois da D1) migration e schema.
2. `avaliacao.service` para pedidos, rotas e `avaliacaoPendente`.
3. Bloqueio da exclusão de conta.
4. `check:estoque`.
5. Frontend: `SecaoAvaliacao`, avaliação no pedido, card, Perfil.
6. e2e.
7. Comentários dos mocks, changelog e roadmap.

## 7. Decisões que preciso de você (recomendação em negrito)

| # | Decisão | Opções |
|---|---|---|
| D1 | A nota fica única ou ganha dimensões? (Seção 1) | A. Nota única / **B. Técnica e comportamental, aditivas** |
| D2 | `colaboracoes` no resumo do Perfil | **Continua só com serviços concluídos** / soma os pedidos concluídos como vendedor |
| D3 | Mensagem do 409 de exclusão com pedido de produto aberto | **Reutilizar o texto de hoje ("pedidos em andamento")** / texto próprio para pedido de produto |
| D4 | O que fazer com o trabalho da 22A que está no working tree | **Commitar numa branch própria (`feat/painel-indicadores`) a partir da `main` antes de começar a 18C, e rodar o e2e dela depois** / guardar com `git stash` / descartar |
| D5 | Avaliar pedido `CANCELADO` | **Não (409)** / sim, só a comportamental |
