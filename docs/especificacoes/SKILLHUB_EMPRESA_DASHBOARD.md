# SkillHub: Fase 20, Papel Empresa e Dashboard-Empresa

Documento de instrução para o Claude Code. Segue o padrão de gate de aprovação: **nada é escrito, instalado ou migrado antes de o João Gabriel aprovar o plano de cada subfase.** Escrito em 01/12/2026 sobre a `main` em `8769df3`. **Esta fase só começa com a 19B mergeada** (ela reaproveita a listagem de colaboradores).

## 1. Regras (valem para tudo)

Valem todas as regras da Seção 1 de `SKILLHUB_PRODUTOS_LOJA.md` e da Seção 1 de `SKILLHUB_COMUNIDADE_INICIO.md` (gate com `docs/planos/PLANO_20X.md`, um PR por subfase, migrations só por `prisma migrate dev`, sem dependência nova, SWR, sem emojis, tokens de cor, padrão de módulo, privacidade, créditos e estoque, e2e 5 vezes seguidas, comparação byte a byte das telas que não mudam). Mais:

1. **Não inicie nada fora desta fase** (SkillMatch, ImpactScore, cobrança, chat). Achados vão para o changelog.
2. **Piloto gratuito** (PDF, Seção 8): **nenhuma cobrança, assinatura, plano ou fatura** entra nesta fase. O modelo "Talent Pipeline as a Service" é construído como funcionalidade; a cobrança é decisão pós-bolsa.

## 2. Estado atual (verificado na `main` em `8769df3`)

- "Empresa" já é um **perfil** (`User.perfil = "Empresa"`, `cnpj`, rota `POST /auth/register/empresa`). A Empresa já contrata serviços, compra e **vende produtos** (`PERFIS_QUE_VENDEM` inclui Empresa).
- Não existe nada específico para Empresa: o `fullName` faz o papel de nome da empresa, não há descrição nem ramo, e a Sidebar não tem item próprio.
- O PDF (Seção 6) descreve o modelo B2B "Talent Pipeline as a Service": dashboards de talentos para micro e pequenas empresas.
- A listagem de colaboradores e o resumo público de avaliações vêm da Fase 19B e do 17D (`mediaETotal`, `/usuarios/:id/resumo`).
- Não existe papel de administrador. Não existe ImpactScore ainda (Fase 22): o dashboard usa a média de avaliações e a contagem de concluídos, e prevê o espaço do índice.

## 3. Divisão

| Subfase | Entrega | Migration |
|---|---|---|
| **20A** | Perfil da Empresa: ramo e "sobre", edição, exibição no resumo público | Sim |
| **20B** | Dashboard-Empresa: resumo, talentos com filtros, pipeline (salvar e acompanhar) | Sim |

## 4. Fase 20A: Perfil da Empresa

- Duas colunas **opcionais** em `User` (só Empresa as preenche): `ramo` (enum: Alimentação, Comércio, Serviços, Tecnologia, Educação, Saúde, Outro) e `sobre` (texto de até 500). Aditivo, sem apagar nada.
- Edição pelo Perfil (diálogo no padrão de `edit-qualidades-dialog`), só para o perfil Empresa; outros perfis recebem 403 se tentarem gravar esses campos pela API.
- `/usuarios/:id/resumo` ganha `ramo` e `sobre` **quando a pessoa é Empresa** (o resto das respostas não muda). Nada de CNPJ, telefone ou endereço em respostas públicas.
- O formulário de cadastro de Empresa **não muda** (os campos novos entram depois, pelo Perfil).

## 5. Fase 20B: Dashboard-Empresa

Rota `/empresa`, só para `perfil = Empresa` com perfil completo (qualquer outro: 403 na API e redirecionamento na tela). Item "Painel da empresa" só na Sidebar de quem é Empresa. Quatro blocos:

1. **Resumo** (derivado das tabelas que existem, sem guardar número): pedidos de serviço publicados por status, contratações (pedidos com `aceitoEm`), concluídos e créditos pagos em serviços e em produtos no mês.
2. **Talentos:** `GET /empresa/talentos` (cursor, `limit`) com filtros: `qualidade` (texto contido nas `competencias`), `cidade`, `notaMinima` (média de avaliações) e `somenteNovos`. Cada item: `AutorResumo`, até 3 qualidades, cidade, média, total de avaliações, **número de pedidos concluídos** e o rótulo "novo talento" abaixo de 3 avaliações. Ordem padrão: mais recentes; opcional por média (só entre quem tem 3 avaliações ou mais). **Sem ranking sugerido**, até o ImpactScore.
3. **Pipeline:** model `TalentoSalvo` (`empresaId`, `talentoId`, `etapa`, `nota` privada de até 300, `createdAt`, `updatedAt`, `@@unique([empresaId, talentoId])`, os dois `Cascade`). Etapas: `INTERESSE`, `CONVERSANDO`, `CONTRATADO`, `DESCARTADO`. Rotas: `POST /empresa/pipeline` (salvar), `PATCH /empresa/pipeline/:talentoId` (etapa e nota), `DELETE` (remover) e `GET` (lista por etapa). Máximo de **200** talentos por empresa, conferido na mesma transação. Sem arrastar e soltar na v1: botões para mudar a etapa.
4. **Histórico com cada talento:** quantos pedidos a Empresa já fez com ele e as avaliações trocadas (só o que as duas partes já podem ver hoje).

Privacidade: o talento **nunca** tem telefone, e-mail, documento ou endereço exposto à Empresa; o contato continua só pelos fluxos que existem (publicar pedido e candidatura, e o WhatsApp do pedido de produto). **Convidar um talento para um pedido fica fora desta fase.**

## 6. Decisões em aberto (recomendação em negrito)

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| 1 | Onde ficam `ramo` e `sobre` | Colunas em `User` / model `EmpresaPerfil` 1:1 | **Colunas em `User`** (menos código, aditivo) |
| 2 | Etapas do pipeline | As 4 acima / mais etapas | **As 4**, simples; o João e o orientador ajustam depois do piloto |
| 3 | Ranking de talentos | Sem ranking / ranking por média | **Sem ranking sugerido na v1**; ordenar por média só como filtro explícito, com o mínimo de 3 avaliações |
| 4 | Quem vê o dashboard | Só Empresa / também Cliente | **Só Empresa** (o Cliente continua com o fluxo normal de contratar) |
| 5 | Exposição de menores | Igual à 19B | **Mesmas regras da 19B (decisão 7)**: nome, foto, qualidades e cidade, só para logados; pergunta levada ao orientador |
| 6 | Convite direto a um talento | Agora / fase futura | **Fase futura** (precisa de notificação, hoje fora de escopo) |
| 7 | Cobrança | Agora / pós-bolsa | **Pós-bolsa.** Nada de plano ou pagamento nesta fase |

## 7. Testes e2e obrigatórios

- **20A:** só Empresa grava `ramo` e `sobre` (os outros perfis recebem 403); validação (ramo fora do enum, `sobre` de 501); o resumo público traz os campos só para Empresa; nenhuma resposta traz CNPJ, telefone ou endereço.
- **20B:** acesso (401, 403 para Cliente e Colaborador, 200 para Empresa com perfil completo; perfil incompleto 403); talentos só com perfil Colaborador completo e sem a conta da plataforma, com os filtros e a paginação por cursor; **privacidade** (sem telefone, e-mail, documento, bairro, endereço); pipeline: salvar, repetir (409), mudar etapa, nota privada que **só a Empresa dona** vê, remover, limite de 200 (e a **corrida** de duas inclusões no limite), isolamento (uma Empresa não vê nem altera o pipeline da outra, 404 ou 403); excluir a conta do talento remove a linha do pipeline (`Cascade`) e excluir a Empresa remove o pipeline (conferir por SQL); resumo x SQL.
- Telas: Sidebar só com o item para Empresa, dashboard com os quatro blocos (carregando, vazio, erro), salvar e mudar a etapa.
- Os testes existentes não mudam de resultado; relate o total antes e depois.

## 8. Fora de escopo

Cobrança e assinatura, convite a talento, chat e notificações, ImpactScore e SkillMatch, painel de KPIs da pesquisa (é a Fase 22), vagas de emprego, importação de currículos, exportação de relatórios.

## 9. Entrega esperada, por subfase

1. `docs/planos/PLANO_20X.md` e pausa para aprovação.
2. Implementação, e2e, verificação visual e changelog.
3. PR com resumo, validadores, total de testes antes e depois (5 rodadas seguidas), capturas a 375 e 1440 px nos dois temas e "Achados fora de escopo".
