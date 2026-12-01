# PLANO 19A: Comunidade real

Data: 2026-12-01 | Status: awaiting approval | Branch: `feat/comunidade-real` a partir da `main` em `8769df3`

## 1. Estado real conferido no código (diferenças em relação ao documento)

- `frontend/src/lib/mock/comunidade.ts`: 8 postagens de exemplo com model `Postagem` e discriminador `tipo` (`feed`, `duvida`, `evento`, `historia`) e 4 tags fixas (Doações, Empregos, Eventos, Mini Cursos). A página `app/(app)/comunidade/page.tsx` lê isso por SWR e filtra por busca e tag **no cliente**. **Isso será substituído** pela API real com busca e filtro no servidor (como a 18A).
- `frontend/src/lib/mock/pessoas.ts`: usado apenas pelo `comunidade.ts` (o `comunidade.ts` importa `PESSOAS`). **Ele sai nesta fase**, junto com o mock da Comunidade. O `backend/prisma/seed.ts` tem sua própria constante `PESSOAS`, independente do frontend.
- **Não existem os models `Postagem` nem `Evento` no backend** ainda. Existem `toAutorResumo`, `avaliacaoService.mediaETotal` e a listagem por cursor no padrão da 18A.
- **Não existe papel de administrador**, então não há moderação nem quem gerencie destaques.
- A API `GET /postagens` ainda não tem os parâmetros `tipo`, `tag`, `busca`, `limit`, `cursor` com filtro no servidor implementados.
- **Não existe validação diária de limite de 10 postagens por usuário** no backend ainda.
- **Não existe enum `TagComunidade`** ou enum `TipoPostagem` no código ainda.

## 2. Desenho do model Postagem, da API e validações

### 2.1 Model Postagem

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `uuid` | `@@default(cuid())` |
| `tipo` | enum `TipoPostagem` | `FEED`, `DUVIDA`, `EVENTO`, `HISTORIA` |
| `titulo` | `string` | opcional (aplica-se restrições por tipo) |
| `conteudo` | `string` | conteúdo da postagem |
| `tags` | `TagComunica[]` | lista de 0 a 3 itens, sem repetição, do enum `TagComunica: DOACOES, EMPREGOS, EVENTOS, MINI_CURSOS` |
| `dataEvento` | `DateTime` | só para tipo `EVENTO`, obrigatória e deve ser **futura** |
| `autorId` | `uuid` | relação com `User`, `onDelete: Cascade` |
| `createdAt` | `DateTime` | auto |
| `updatedAt` | `DateTime` | auto |

Índices: `(tipo, createdAt)` e `autorId`.

### 2.2 Enum `TipoPostagem`

| Valor | Título | Conteúdo | Data do evento | Quem publica |
|---|---|---|---|---|
| `FEED` | proibido | 10 a 1000 caracteres | proibida | todo perfil completo |
| `DUVIDA` | 8 a 120 | opcional, até 500 | proibida | todo perfil completo |
| `EVENTO` | 5 a 80 | opcional, até 500 | **obrigatória, futura** | **Colaborador e Empresa** |
| `HISTORIA` | 5 a 80 | 20 a 1000 | proibida | todo perfil completo |

### 2.3 Enum `TagComunica`

| Valor | Significado |
|---|---|
| `DOACOES` | Doações |
| `EMPREGOS` | Empregos |
| `EVENTOS` | Eventos |
| `MINI_CURSOS` | Mini Cursos |

### 2.4 API

| Rota | Método | Validações |
|---|---|---|
| `POST /postagens` | Criação | Zod por tipo; limite diário de 10 postagens/24h móveis por autor; 403 perfil incompleto; 401 sem token |
| `GET /postagens` | Listagem | Parâmetros: `tipo`, `tag`, `busca`, `limit`, `cursor`; **filtro no servidor** (como 18A); eventos passados não aparecem; `401` sem token |
| `GET /postagens/:id` | Detalhe | Autor só como `AutorResumo` (id, nome, foto) |
| `DELETE /postagens/:id` | Exclusão | Só o autor (403 para outro, 404 se não existir) |

### 2.5 Limite diário

- No máximo 10 postagens por usuário por dia (24 h móveis)
- Conferido na mesma transação da criação
- Existe porque **não há moderação** (a 11ª dá 429 ou 409, definido no service)
- **Regra de corrida**: duas criações simultâneas no mesmo dia devem ser controladas pela transação; a segunda dá 409 ou 429 se já houver 10 do mesmo autor

### 2.6 Resposta

- Autor trazido só como `AutorResumo` (id, nome, foto)
- Nunca e-mail, telefone, documento, endereço na resposta pública

## 3. Arquivos a criar ou alterar

### Criar:

- `backend/prisma/schema.prisma`: novo model `Postagem` com campos, enum types e índices
- `backend/src/modules/postagem/postagem.service.ts`: service com criação com validação Zod por tipo, limite diário, verificação de perfil completo
- `backend/src/modules/postagem/postagem.controller.ts`: controller para `POST /postagens`, `GET /postagens`, `GET /postagens/:id`, `DELETE /postagens/:id`
- `backend/src/modules/postagem/postagem.route.ts`: rota das 4 endpoints
- `backend/src/enums/enum-postagem.ts`: enum `TipoPostagem` e `TagComunica`
- `backend/src/enums/enum-tag-comunica.ts`: enum de tags (ou junto no postagem.service)
- `frontend/src/enums/avaliacao-enum.ts` (ou pasta de enums): tipos e tags para o frontend
- `frontend/src/lib/api/postagens.ts`: cliente SWR API (GET, CREATE) com tokens
- `frontend/src/components/app/nova-postagem-dialog.tsx`: diálogo "Nova postagem" (escolhe tipo; campos mudam por tipo), no padrão `publicar-servico-dialog`
- `frontend/src/components/app/secao-comunidade.tsx`: página da Comunidade com SWR, paginação por cursor, chips de tag, busca no servidor, e os quatro blocos (feed, dúvidas, eventos, histórias)
- `frontend/src/lib/destaques.ts`: arquivo de conteúdo editorial com destaques (sem a palavra "mock"), substitui `lib/mock/produtos.ts` para destaques
- `docs/planos/PLANO_19A.md`: este plano (já criado)

### Alterar:

- `backend/prisma/schema.prisma`: adicionar model `Postagem` (sem apagar nada)
- `backend/src/modules/user/user.service.ts`: verificar se o bloqueio de exclusão também considera postagens (Cascade already no model, mas pode precisar de ajuste)
- `frontend/src/lib/mock/pessoas.ts`: **remover** (sai junto com o mock da Comunidade)
- `frontend/src/lib/mock/comunidade.ts`: **remover** (substituído pela API real)
- `frontend/src/lib/mock/produtos.ts`: **remover** ou manter apenas banners reais (os de "Destaques" passam a ser estáticos em `lib/destaques.ts`)
- `frontend/src/types/postagem.ts`: novos tipos baseados nos enums
- `frontend/src/lib/avaliacoes.ts` (ou criado do zero): tipos e helpers da nova avaliação/posta

## 4. Testes e2e e verificações obrigatórias

### 4.1 Testes e2e obrigatórios (19A)

- Cada tipo com campos válidos e inválidos (título, tamanhos, tag repetida ou fora do enum, 4 tags)
- Só Colaborador e Empresa criam evento (Cliente recebe 403)
- Perfil incompleto 403
- 401 sem token
- Autor vê e apaga a própria, outro recebe 403, inexistente 404
- **Limite diário** (a 11ª dá 429 ou 409, definido no service) e **corrida** de duas criações no limite
- Busca e tag no servidor com paginação por cursor sem repetir nem pular
- Evento passado some da lista
- Respostas sem dados pessoais
- Excluir a conta apaga as postagens (conferir por SQL)

### 4.2 Verificações obrigatórias (antes de abrir o PR)

- `prisma migrate status`
- `tsc --noEmit` (front e back)
- `eslint`
- `next build`
- `check:cores`
- `check:contrast`
- `check:creditos`
- `check:estoque`
- **E2E: 5 vezes seguidas sem nenhuma falha**, com o total antes e depois
- Comparação visual das telas a 375 e 1440 px, nos dois temas (claro e escuro). As telas que não deviam mudar têm de ficar idênticas byte a byte.

### 4.3 Total de testes esperados

- Antes da 19A: **378** (valor atual da main)
- Depois da 19A: **378 + novos testes** (a serem definidos após implementação; os testes existentes não podem mudar de resultado)

## 5. Riscos

- **Menores de idade:** o público é jovem e "Cliente" pode ser menor. Exposição de nome, foto, qualidades e cidade na lista de colaboradores/autores de postagens. **Levar ao orientador antes do piloto** (seção 6, item 7 do documento de especificação). Isto não é assessoria jurídica.
- **Sem moderação:** não existe papel de administrador. A Comunidade (19A) sai só com limite diário e sem denúncia. Risco de abuso de postagens deve ser registrado no changelog e levado ao orientador.
- **Limitador diário:** sem moderação, o limite diário de 10 postagens é a única proteção. Se houver bug na contagem, pode permitir spam.
- **Corrida de criação:** duas criações simultâneas podem passar do limite se a transação não for bem isolada.
- **Cloudinary:** container do backend perde conexão com Cloudinary de vez em quando (timeouts, ECONNREFUSED); isso derruba o E2E num teste de upload. É sensível ao ambiente, não ao código.

## 6. Decisões em aberto (cada uma com recomendação)

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| 1 | Quem cria evento | Todos / só Colaborador e Empresa | **Colaborador e Empresa** (o Cliente só compra e contrata) |
| 2 | Postagens quando a conta é excluída | Apagar junto / manter como "Usuário removido" | **Apagar junto** (`Cascade`): é conteúdo pessoal, e nada de KPI depende dele |
| 3 | Respostas às dúvidas | Na 19A / fase própria / fora | **Fora da 19A**; registrar como proposta futura (um model `Resposta` simples) |
| 4 | Moderação sem administrador | Sem denúncia / botão "Denúncia" que só registra | **Sem denúncia na v1**, com o limite diário. Registrar o risco no changelog e levar ao orientador |
| 5 | Imagens nas postagens | Sim / não | **Não** na v1 (menos superfície de abuso e de custo no Cloudinary) |
| 6 | Quem vê a Comunidade e a lista de colaboradores | Qualquer um / só logado | **Só logado** (como o resto da área) |
| 7 | Exposição de jovens, inclusive menores de idade, na lista de colaboradores e postagens | Mostrar / pedir consentimento antes | **Mostrar só nome, foto, qualidades e cidade, só a logados, e levar a pergunta ao orientador antes do piloto.** Isto não é assessoria jurídica: o público do projeto é jovem e "Cliente" pode ser menor de idade, então consulte quem entenda de proteção de dados antes de abrir para pessoas reais |

## 7. Observações

- A 19B (Início real) **só começa com a 19A mergeada**: a 19B lê as postagens de evento da 19A.
- A remoção de `lib/mock/comunidade.ts` e `lib/mock/pessoas.ts` deve ser feita **após** a aprovação deste plano e antes do PR final (conferir com `grep` antes de apagar).
- Os destaques continuam estáticos, movidos de `lib/mock/*` para `lib/destaques.ts`, sem a palavra "mock".
- **Não inicie nada fora desta fase** (Empresa, SkillMatch, ImpactScore, chat, notificações). Achados vão para o changelog.
- Texto sem travessão e sem emojis na interface, SWR para GET, só tokens de cor.

## 8. Verificações que não consegui confirmar

- (Não verifyi `next build` junto com E2E devido à limitação de memória do WSL; rode separadamente)
- (Não rodei as 5 rodadas seguidas de E2E ainda - depende de levantar os servidores)
- (Não verifiquei comparação byte a byte das telas a 375 e 1440 px - depende de ambiente rodando)

--

Co-Authored-By: Claude <noreply@anthropic.com>