# Plano da subfase 21B: registro das recomendações

> Segue `docs/especificacoes/SKILLHUB_SKILLMATCH_V1.md` (Seções 1, 5 e 8) e `docs/skillmatch_catalogo_e_recomendacoes.md` (Seção 12).
> **Status: aguardando aprovação do João Gabriel (02/12/2026).** Nenhum código ou migration da 21B foi escrito.

## 0. Estado real conferido (`main` em `4765e821`)

- Não existe nenhum recomendador. A especificação coloca o algoritmo na 21C e as telas na 21D.
- Existem: o questionário (`PreferenciaUsuario.areas`), `Servico.categoria`, `candidatar` e `aceitar` em `candidatura.service`, e a linha "Serviços" do Início (`inicio/servicos-recentes.tsx`), que mostra os pedidos mais recentes para todos.
- O banco local ainda tem tabelas vazias do SkillMatch descartado; as migrations novas continuam sendo geradas num banco temporário.

**Problema de fundo:** a 21B sozinha não registraria nada, porque nada é recomendado. Para a série histórica começar agora, este plano traz junto o baseline `v0` e uma linha mínima na tela (um pedaço da 21C e da 21D). É a decisão D1.

## 1. Baseline `v0` (grupo de controle, sem pontuação)

Só para o perfil **Colaborador**. Candidatos: pedidos `ABERTO`, de outra pessoa, sem candidatura do usuário, sem prazo vencido e não descartados. Devolve até 10, do mais recente para o mais antigo:
- se o usuário marcou áreas no questionário: só das categorias correspondentes, motivo `AREA_DE_INTERESSE`;
- se pulou ou marcou só "Ainda não sei": todos, motivo `GERAL` (o catálogo, Seção 12.2, pede que recomendações gerais sejam identificadas assim).

## 2. Banco (uma migration)

`Recomendacao`: `id`, `userId` (`Cascade`), `servicoId` opcional (`SetNull`), `versao` (`"v0"`), `grupo` (`"CONTROLE"`), `posicao`, `motivo`, `mostradaEm`, `clicadaEm?`, `candidatouEm?`, `aceitaEm?`, `descartadaEm?`. `@@unique([userId, servicoId, versao])`, `@@index([versao, mostradaEm])`. Nenhum dado pessoal além dos ids.

**Diferença em relação à especificação:** ela previa um único campo `acao` que só avança. Com ele, quem clica e depois se candidata perde o registro do clique. Colunas de data guardam cada passo e o momento dele.

## 3. API

- `GET /recomendacoes`: calcula o `v0`, grava as novas com `createMany` e `skipDuplicates`, e devolve os pedidos no formato de `/servicos`, com `recomendacaoId` e `motivo`. 403 para quem não é Colaborador.
- `POST /recomendacoes/:id/clique` e `POST /recomendacoes/:id/descartar`: só o dono (403 para outro, 404 se não existir); repetir não muda a primeira data.
- `candidatar` e `aceitar` marcam `candidatouEm` e `aceitaEm` do par (usuário, pedido), se houver recomendação.

**Outra diferença:** a especificação pede essa marcação dentro das transações existentes. Proponho fazê-la **depois** que a transação der certo, com o erro só registrado no log. Uma falha no registro de pesquisa não pode impedir uma contratação nem mexer no fluxo de créditos (D4).

## 4. Tela (mínima)

Linha "Para você" no Início, só para Colaborador, reaproveitando o card atual: motivo em texto ("Da sua área de interesse" ou "Recente na plataforma"), "Saiba Mais" (registra o clique) e "Não é para mim" (descarta e some). Sem itens, a linha não aparece. A linha "Serviços" continua igual. Nada de chamar de "melhor para você".

## 5. Arquivos

- `backend/prisma/schema.prisma` e a migration.
- `backend/src/modules/recomendacao/` (`schema`, `repository`, `service`, `controller`, `baseline.ts` como função pura) e `api/routes/recomendacao.route.ts`.
- `candidatura.service.ts` (duas chamadas após o sucesso).
- `frontend/src/lib/recomendacoes.ts`, `inicio/para-voce.tsx`, `inicio/page.tsx`.
- `e2e/fluxos.mjs` e `docs/CHANGELOG_MIGRACAO.md`.

## 6. Testes e verificações

- 401, 403 (Cliente e Empresa), filtro por área, `GERAL` para quem pulou, nunca o próprio pedido, o já candidatado, o vencido ou o descartado.
- Chamar duas vezes não duplica (SQL); clique e descarte só do dono; a primeira data não muda.
- Candidatar e aceitar marcam as datas; a conservação de saldos mais reservas continua passando.
- Excluir a conta apaga as linhas; pedido apagado deixa `servicoId` nulo; resposta sem dados pessoais.
- Tela: a linha só aparece para Colaborador, "Não é para mim" some o item.
- `prisma migrate status`, `tsc`, `eslint`, `next build`, checks e o E2E **5 vezes seguidas**. A tela do Início muda de propósito; as outras não.

## 7. Limitações que ficam registradas

- "Mostrada" significa **entregue pela API**, não necessariamente vista na tela. A precisão calculada depois será um piso.
- Uma candidatura feita por outra tela conta para a recomendação se o pedido já tinha sido mostrado.
- Sem comparação A/B ainda: só existe o `v0`.
- A 21E (métricas) e a definição de "relevante" continuam dependendo do orientador.

## 8. Decisões (recomendação em negrito)

| # | Decisão | Opções |
|---|---|---|
| D1 | A 21B inclui o baseline `v0` e a linha "Para você"? | **Sim, senão nada é registrado** / só tabela e API |
| D2 | Para quem | **Só Colaborador** / todos |
| D3 | O botão "Não é para mim" entra agora? | **Sim, é o único sinal negativo e dado não registrado se perde** / só na 21D |
| D4 | Marcar candidatura e aceite | **Depois da transação** / dentro dela, como na especificação |
| D5 | Trabalho na `main`, sem branch e sem PR, como você pediu | **Commits locais; push só quando você pedir** |
