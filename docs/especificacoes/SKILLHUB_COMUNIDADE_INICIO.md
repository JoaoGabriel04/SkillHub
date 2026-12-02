# SkillHub: Fase 19, Comunidade e Início reais

Documento de instrução para o Claude Code. Segue o padrão de gate de aprovação: **nada é escrito, instalado ou migrado antes de o João Gabriel aprovar o plano de cada subfase.** Escrito em 01/12/2026 sobre a `main` em `8769df3` (18C mergeada).

## 1. Regras (valem para tudo)

Valem **todas** as regras da Seção 1 de `SKILLHUB_PRODUTOS_LOJA.md` (gate por subfase com `docs/planos/PLANO_19X.md` e pausa, um PR por subfase a partir da `main` atualizada, migrations só por `prisma migrate dev`, sem dependência nova sem pedir, SWR para GET, sem emojis, só tokens de cor, Repository/Service/Controller/Route, Zod, `AppError`, `authenticate`, privacidade por `toAutorResumo`, créditos só pelo `credito.service`, estoque só pelo `produto.repository`, telas que não mudam ficam idênticas byte a byte a 375 e 1440 px nos dois temas, verificações obrigatórias e **e2e 5 vezes seguidas**, changelog no padrão, planos em `docs/planos/`). Mais:

1. **Não inicie nada fora desta fase** (Empresa, SkillMatch, ImpactScore, chat, notificações). Achados vão para o changelog.
2. **Os `.md` de planos não vão para a raiz.** Planos em `docs/planos/`.
3. Telas sem desenho no Figma: reaproveite `ProfileDialog`, `publicar-servico-dialog`, `ContentCard`, `ScrollRow`, `Estrelas`. Os desenhos que existem são `designs/New Comunidade.png`, `New Início.png` e `New Início - Desktop.png`.

## 2. Estado atual (verificado na `main` em `8769df3`)

- `frontend/src/lib/mock/comunidade.ts`: 8 postagens de exemplo, com um único model e um discriminador `tipo` (`feed`, `duvida`, `evento`, `historia`) e 4 tags fixas (Doações, Empregos, Eventos, Mini Cursos). A página `app/(app)/comunidade/page.tsx` lê isso por SWR e filtra por busca e tag **no cliente**.
- `lib/mock/pessoas.ts` só é usado por esse mock (o `comunidade.ts` importa `PESSOAS`). **Ele sai nesta fase**, junto com o mock da Comunidade. Confira com `grep` antes de apagar.
- Início (`app/(app)/inicio/`): serviços recentes e produtos relevantes **já vêm da API**. Ainda são exemplo: `mock.ts` com 3 banners de **eventos** (ícone, fundo, texto, botão) e a linha de **colaboradores** (só nomes).
- Produtos (`/produtos`): os banners de "Destaques" são estáticos em `lib/mock/produtos.ts` (campanhas da plataforma, não produtos).
- Backend: não existem os models `Postagem` nem `Evento`. Existem `toAutorResumo` (o que sai sobre outra pessoa), `avaliacaoService.mediaETotal` e a listagem por cursor no padrão da 18A.
- **Não existe papel de administrador**, então não há moderação nem quem gerencie destaques.

## 3. Divisão

| Subfase | Entrega | Migration |
|---|---|---|
| **19A** | Comunidade real: `Postagem`, criar, listar com busca e filtros no servidor, ver e excluir a própria | Sim |
| **19B** | Início real: eventos vindos das postagens, listagem de colaboradores, destaques saem do `mock` | Não |

Uma não depende da outra em código, mas a 19B lê as postagens de evento da 19A: **a 19B só começa com a 19A mergeada.**

## 4. Fase 19A: Comunidade

### 4.1 Modelo

`Postagem`: `id`, `tipo` (enum `FEED`, `DUVIDA`, `EVENTO`, `HISTORIA`), `titulo` (opcional), `conteudo`, `tags` (lista do enum `TagComunidade`: `DOACOES`, `EMPREGOS`, `EVENTOS`, `MINI_CURSOS`), `dataEvento` (só evento), `autorId` (relação com `User`, `onDelete: Cascade`), `createdAt`, `updatedAt`. Índices por `(tipo, createdAt)` e `autorId`. Mantenha o rótulo bonito das tags e dos tipos em um `*.map.ts`, como `categoria.map.ts` e `status.map.ts`.

### 4.2 Regras por tipo (validação Zod)

| Tipo | Título | Conteúdo | Data do evento | Quem publica |
|---|---|---|---|---|
| Feed | proibido | 10 a 1000 caracteres | proibida | todo perfil completo |
| Dúvida | 8 a 120 | opcional, até 500 | proibida | todo perfil completo |
| Evento | 5 a 80 | opcional, até 500 | obrigatória, **futura** | **Colaborador e Empresa** |
| História | 5 a 80 | 20 a 1000 | proibida | todo perfil completo |

Tags: de 0 a 3 por postagem, sem repetição. Perfil incompleto não publica (403, como em serviços e produtos).

### 4.3 API

- `POST /postagens`, `GET /postagens` (`tipo`, `tag`, `busca`, `limit`, `cursor`; a busca e o filtro de tag **no servidor**, como a 18A), `GET /postagens/:id`, `DELETE /postagens/:id` (só o autor; 403 para outro, 404 se não existir).
- Eventos passados não aparecem na listagem padrão (`GET /postagens?tipo=EVENTO` devolve os futuros, do mais próximo para o mais distante).
- A resposta traz o autor só como `AutorResumo` (id, nome, foto). Nunca e-mail, telefone, documento, endereço.
- **Limite diário:** no máximo 10 postagens por usuário por dia (24 h móveis), conferido na mesma transação da criação. Existe porque **não há moderação**.
- **Sem edição** na v1 (apagar e publicar de novo).

### 4.4 Frontend

- A página real com SWR e paginação por cursor (carregar mais), chips de tag e busca que filtram **no servidor**, e os quatro blocos da tela atual (feed, dúvidas, eventos, histórias) com o desenho existente.
- Diálogo "Nova postagem" (escolhe o tipo; os campos mudam por tipo), no padrão de `publicar-servico-dialog`. Excluir a própria com confirmação.
- Estados de carregando, vazio e erro com "Tentar de novo", como em "Suas compras" (18B).
- Remover `lib/mock/comunidade.ts` e `lib/mock/pessoas.ts` (após o `grep`).

## 5. Fase 19B: Início real

- **Eventos do Início:** os próximos eventos das postagens (de 3 a 5), no carrossel que existe hoje. O botão do banner abre o evento na Comunidade. Sem evento futuro, a seção mostra um estado vazio com um convite a publicar.
- **Destaques** (banners de guias da plataforma em `/produtos`, e o banner "Guia essencial" do Início): **continuam estáticos**, movidos de `lib/mock/*` para um arquivo de conteúdo editorial (`lib/destaques.ts`), sem a palavra "mock". Destaques gerenciáveis dependem do papel de administrador (Fase 22) e ficam registrados como pendência.
- **Colaboradores:** `GET /usuarios/colaboradores` (cursor, `limit`), só `perfil = Colaborador`, perfil completo, sem a conta da plataforma. Cada item: `AutorResumo`, até 3 qualidades (`competencias`), média e total de avaliações (`mediaETotal`) e **só a cidade** (nunca bairro nem endereço). Ordem: **mais recentes primeiro**, sem ranking, até existirem o ImpactScore e o SkillMatch. Rótulo "novo talento" com menos de 3 avaliações.
- A linha de colaboradores do Início passa a usar isso; clicar abre o resumo público que o Perfil já tem (`/usuarios/:id/resumo`).

## 6. Decisões em aberto (recomendação em negrito; o João confirma na aprovação de cada plano)

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| 1 | Quem cria evento | Todos / só Colaborador e Empresa | **Colaborador e Empresa** (o Cliente só compra e contrata) |
| 2 | Postagens quando a conta é excluída | Apagar junto / manter como "Usuário removido" | **Apagar junto** (`Cascade`): é conteúdo pessoal, e nada de KPI depende dele |
| 3 | Respostas às dúvidas | Na 19A / fase própria / fora | **Fora da 19A**; registrar como proposta futura (um model `Resposta` simples) |
| 4 | Moderação sem administrador | Sem denúncia / botão "Denunciar" que só registra | **Sem denúncia na v1**, com o limite diário. Registrar o risco no changelog e levar ao orientador |
| 5 | Imagens nas postagens | Sim / não | **Não** na v1 (menos superfície de abuso e de custo no Cloudinary) |
| 6 | Quem vê a Comunidade e a lista de colaboradores | Qualquer um / só logado | **Só logado** (como o resto da área) |
| 7 | Exposição de jovens, inclusive menores de idade, na lista de colaboradores | Mostrar / pedir consentimento antes | **Mostrar só nome, foto, qualidades e cidade, só a logados, e levar a pergunta ao orientador antes do piloto.** Isto não é assessoria jurídica: o público do projeto é jovem e "Cliente" pode ser menor de idade, então consulte quem entenda de proteção de dados antes de abrir para pessoas reais |

## 7. Testes e2e obrigatórios

- **19A:** cada tipo com seus campos válidos e inválidos (título, tamanhos, data passada, tag repetida ou fora do enum, 4 tags); só Colaborador e Empresa criam evento (Cliente recebe 403); perfil incompleto 403; 401 sem token; autor vê e apaga a própria, outro recebe 403, inexistente 404; **limite diário** (a 11ª dá 429 ou 409, definido no plano) e **corrida** de duas criações no limite; busca e tag no servidor com paginação por cursor sem repetir nem pular; evento passado some da lista; respostas sem dados pessoais; excluir a conta apaga as postagens (conferir por SQL).
- **19B:** a lista de colaboradores só traz perfil Colaborador completo; sem a conta da plataforma; sem telefone, e-mail, documento, bairro nem endereço; "novo talento" com menos de 3 avaliações; paginação; o Início mostra eventos reais e o estado vazio.
- Telas: Comunidade (carregando, vazio, erro, criar cada tipo, apagar com confirmação), Início com e sem evento.
- Os testes existentes não podem mudar de resultado (hoje: 378 antes da 19A; relate o total antes e depois).

## 8. Fora de escopo

Chat, notificações, e-mail, respostas e comentários, curtidas, imagens, denúncia e moderação, edição de postagem, inscrição em evento, qualquer lógica de SkillMatch ou ImpactScore, destaques gerenciáveis.

## 9. Entrega esperada, por subfase

1. `docs/planos/PLANO_19X.md` e pausa para aprovação.
2. Implementação, e2e, verificação visual e changelog.
3. PR com resumo, resultado de todos os validadores, total de testes antes e depois (5 rodadas seguidas), capturas das telas novas a 375 e 1440 px nos dois temas e "Achados fora de escopo".
