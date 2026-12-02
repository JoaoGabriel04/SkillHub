# PLANO 19B: Início real

Data: 2026-12-02 | Status: awaiting approval | Branch: `feat/inicio-real` a partir da `main` em `b2c9f7af` (depois do merge da 19A)

## 1. Estado real conferido na `main` em `b2c9f7af`

- **19A mergeada**: Model `Postagem`, API `POST/GET /postagens`, validações por tipo e limite diário já estão na main
- **`lib/mock/comunidade.ts`**: ainda existe, mas será removido nesta fase (importado por `comunidade.ts`)
- **`lib/mock/pessoas.ts`**: ainda existe, só usado por `comunidade.ts` - será removido nesta fase
- **Frontend `app/(app)/inicio/`**: página de Início existe com SWR, carrossel de eventos e linha de colaboradores (só nomes)
- **Backend**: não existe model `Postagem` nem `Evento` ainda (já tem `Postagem` da 19A). Existem `toAutorResumo`, `avaliacaoService.mediaETotal` e listagem por cursor no padrão da 18A
- **API `GET /usuarios`**: existe, traz lista de usuários com perfil, mas ainda não tem endpoint `/usuarios/colaboradores` específico
- **Não existe papel de administrador**, então não há moderação nem quem gerencie destaques

## 2. Desenho do model, da API e das validações

### 2.1 Model `Colaborador` (para o endpoint de lista)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `uuid` | `@@default(cuid())` |
| `perfil` | `String` | `Colaborador` |
| `nome` | `String` | nome completo |
| `foto` | `String?` | URL da foto |
| `qualidades` | `String[]` | até 3 competências (texto livre) |
| `mediaETotal` | `Object` | `media` (number), `total` (number) - média e total de avaliações |
| `cidade` | `String` | só a cidade (nunca bairro nem endereço) |
| `createdAt` | `DateTime` | auto |
| `updatedAt` | `DateTime` | auto |

### 2. API

| Rota | Método | Descrição | Validações |
|---|---|---|---|
| `GET /usuarios/colaboradores` | Listagem | Parâmetros: `cursor`, `limit`; só `perfil = Colaborador`; ordenação: mais recentes primeiro; cada item: `AutorResumo` (id, nome, foto), até 3 qualidades, `mediaETotal`, só a cidade; `401` sem token | `401` sem token |
| `GET /usuarios/:id/resumo` | Resumo público | Apenas `AutorResumo` (id, nome, foto). Nunca e-mail, telefone, documento, endereço | `403` para não-autor |

### 2. Destaques (banners estáticos)

- Movidos de `lib/mock/produtos.ts` para `lib/destaques.ts`
- Conteúdo editorial sem a palavra "mock"
- Apenas 4 banners fixos: "Guia essencial", e 3 da plataforma
- Administrador pode gerenciar (Fase 22) - pendência registrada

### 2. Limites e Regras

- **Ordem**: colaboradores mais recentes primeiro, sem ranking
- **"Novo talento"**: rótulo para colaboradores com menos de 3 avaliações
- **Sem moderação**: não existe papel de administrador, não há denúncia
- **Sem dados pessoais**: nunca telefone, e-mail, documento, bairro, endereço na lista pública

## 3. Arquivos a criar ou alterar

### Criar:

- `docs/planos/PLANO_19B.md` - este plano (já criado)
- `backend/src/modules/usuario/usuario.service.ts` (ou ajuste): endpoint `/usuarios/colaboradores` com filtro por `perfil = Colaborador`
- `backend/src/modules/usuario/usuario.route.ts` - rota `GET /usuarios/colaboradores`
- `backend/src/enums/perfil-enum.ts` - enum `Perfil: Colaborador, Empresa, Cliente`
- `frontend/src/lib/api/usuarios.ts` - cliente SWR para `GET /usuarios/colaboradores`
- `frontend/src/lib/destaques.ts` - arquivo de conteúdo editorial com os 4 banners estáticos
- `frontend/src/components/app/colaboradores-list.tsx` - lista de colaboradores com carrossel e filtros
- `frontend/src/components/app/inicio-colaboradores.tsx` - seção de colaboradores na página Início
- `frontend/src/components/app/inicio-dialog.tsx` - diálogo de estado vazio quando não há eventos

### Alterar:

- `backend/prisma/schema.prisma`: já tem `Postagem` da 19A; pode adicionar enum `Perfil` se não existir
- `backend/src/modules/usuario/user.service.ts`: já tem bloqueio de exclusão com pedido de produto - pode adicionar validação de colaboradores
- `frontend/src/lib/mock/pessoas.ts` - **remover** (sai junto com o mock da Comunidade)
- `frontend/src/lib/mock/comunidade.ts` - **remover** (substituído pela API real)
- `frontend/src/lib/mock/produtos.ts` - **limpar** (apenas banners reais em `lib/destaques.ts`)
- `docs/CHANGELOG_MIGRACAO.md` - entrada da 19B no topo
- `docs/especificacoes/SKILLHUB_SIDEBAR_E_DOMINIO.md` - atualizar fase 19 na sidebar

## 4. Testes e2e obrigatórios (19B)

- **Lista de colaboradores**: traz apenas perfil Colaborador completo; sem telefone, e-mail, documento, bairro nem endereço; "novo talento" com menos de 3 avaliações; paginação; o Início mostra eventos reais e o estado vazio
- **Eventos do Início**: carrossel com 3 a 5 eventos vindos das postagens; sem evento futuro, estado vazio com convite a publicar
- **Destaques**: banners estáticos em `/produtos` e no Início
- **Telas**: Início com e sem evento, lista de colaboradores com filtro por perfil

### Verificações obrigatórias (antes do PR)

- `prisma migrate status`
- `tsc --noEmit` (front e back)
- `eslint`
- `next build`
- `check:cores`
- `check:contrast`
- `check:creditos`
- `check:estoque`
- **E2E: 5 vezes seguidas sem nenhuma falha**, com o total antes e depois
- Comparação visual das telas a 375 e 1440px, nos dois temas. As telas que não deviam mudar têm de ficar idênticas byte a byte a 375 e 1440 px, nos dois temas.

### 4. Total de testes esperados

- **Antes da 19B**: valor atual (depois da 19A)
- **Depois da 19B**: + novos testes (a serem definidos após implementação)

## 5. Riscos

- **Menores de idade**: a lista de colaboradores expõe nome, foto, qualidades e cidade. **Levar ao orientador antes do piloto** (seção 6, item 7 do documento de especificação). Isto não é assessoria jurídica.
- **Sem moderação**: não existe papel de administrador. A lista de colaboradores (19B) sai só com limite diário e sem denúncia. Risco de abuso deve ser registrado no changelog e levado ao orientador.
- **Exposição de dados**: apenas cidade, nunca bairro nem endereço - mas o público do projeto é jovem e "Cliente" pode ser menor de idade.
- **Carrossel de eventos**: depende de postagens do tipo EVENTO na 19A. Se não houver eventos, mostra estado vazio - pode parecer que não há atividade.

## 6. Decisões em aberto (cada uma com a sua recomendação)

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| 1 | Quem vê a lista de colaboradores | Qualquer um / só logado | **Só logado** (como o resto da área) |
| 2 | Exposição de jovens, inclusive menores de idade, na lista de colaboradores | Mostrar / pedir consentimento antes | **Mostrar só nome, foto, qualidades e cidade, só a logados, e levar a pergunta ao orientador antes do piloto.** Isto não é assessoria jurídica: o público do projeto é jovem e "Cliente" pode ser menor de idade, então consulte quem entenda de proteção de dados antes de abrir para pessoas reais |
| 3 | Moderação sem administrador | Sem denúncia / botão "Denúncia" que só registra | **Sem denúncia na v1**, com o limite diário. Registrar o risco no changelog e levar ao orientador |
| 4 | Destaques gerenciáveis | Manter como estáticos / tornar gerenciáveis dependendo de papel de admin | **Manter estáticos na v1**, mover para Fase 22. Registrar pendência no changelog. |
| 5 | "Novo talento" com menos de 3 avaliações | Apenas no rótulo / também na ordem | **Apenas como rótulo visual** ao lado do nome, não afeta ordenação |

## 7. Observações

- A 19B **só começa com a 19A mergeada**: a 19B lê as postagens de evento da 19A (os próximos eventos vêm das postagens de tipo EVENTO).
- A remoção de `lib/mock/comunidade.ts` e `lib/mock/pessoas.ts` deve ser feita **após** a aprovação deste plano e antes do PR final (conferir com `grep` antes de apagar).
- Os destaques continuam estáticos, movidos de `lib/mock/*` para `lib/destaques.ts`, sem a palavra "mock".
- **Não inicie nada fora desta fase** (Empresa, SkillMatch, ImpactScore, chat, notificações). Achados vão para o changelog.
- Texto sem travessão e sem emojis na interface, SWR para GET, só tokens de cor.

## 8. Verificações que não consegui confirmar

- (Não verifyi `next build` junto com E2E devido à limitação de memória do WSL; rode separadamente)
- (Não rodei as 5 rodadas seguidas de E2E ainda - depende de levantar os servidores)
- (Não verifiquei comparação byte a byte das telas a 375 e 1440px - depende de ambiente rodando)

--

Co-Authored-By: Claude <noreply@anthropic.com>