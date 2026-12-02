# PLANO 20A: Perfil da Empresa

Data: 2026-12-02 | Status: awaiting approval | Branch: `feat/empresa-perfil` a partir da `main` em `ce4d1fde` (depois do merge da 19B)

## 1. Estado real conferido na `main` em `ce4d1fde`

- **19B mergeada**: lista de colaboradores e resumo público de avaliações já estão disponíveis
- **Perfil "Empresa"** já existe em `User.perfil = "Empresa"`, com `cnpj` único
- **`POST /auth/register/empresa`** já existe para registro de empresas
- **`PERFIS_QUE_VENDEM`** inclui Empresa - empresas já podem comprar e vender produtos
- **Sidebar**: não tem item próprio para Empresa ainda
- **Backend**: não existem as colunas `ramo` e `sobre` opcionais em `User` ainda
- **Frontend**: não há diálogo de edição de ramo/sobre para Empresa; Sidebar não tem item próprio

## 2. Desenho do Perfil da Empresa

### 2.1 Campos Opcionais em `User`

| Campo | Tipo | Regras |
|---|---|---|
| `ramo` | enum `RamoEmpresa` | opcional, só para perfil Empresa; enum: `ALIMENTACAO`, `COMERCIO`, `SERVICOS`, `TECNOLOGIA`, `EDUCACAO`, `SAUDE`, `OUTRO` |
| `sobre` | `string` | opcional, só para perfil Empresa; até 500 caracteres; texto livre sobre a empresa |

### 2.2 enum `RamoEmpresa`

| Valor | Significado |
|---|---|
| `ALIMENTACAO` | Alimentação |
| `COMERCIO` | Comércio |
| `SERVICOS` | Serviços |
| `TECNOLOGIA` | Tecnologia |
| `EDUCACAO` | Educação |
| `SAUDE` | Saúde |
| `OUTRO` | Outro |

### 2.2 API

| Rota | Método | Descrição | Validações |
|---|---|---|---|
| `PATCH /usuario/empresa` | Edição | Apenas perfil Empresa pode editar `ramo` e `sobre`; outros perfis recebem 403 | `403` para perfis não-Empresa; `401` sem token |
| `GET /usuario/:id/empresa` | Resumo | Apenas `ramo` e `sobre` do perfil Empresa; para perfis não-Empresa, retorna 403 ou dados vazios | `403` para perfis não-Empresa |

### 2.3 Frontend

- Diálogo "Editar Empresa" (no padrão `edit-qualidades-dialog`), somente para perfil Empresa
- Exibição do ramo e do `sobre` no resumo público do usuário (quando perfil for Empresa)
- Item na Sidebar para perfil Empresa (item próprio)

### 2.4 Migração

- Adicionar campos `ramo` e `sobre` opcionais em `User` (sem apagar nada)
- `ramo` é enum `RamoEmpresa`; `sobre` é `string` sem limite no Prisma (validação de 500 chars no service/controller)

## 3. Arquivos a criar ou alterar

### Criar:

- `docs/planos/PLANO_20A.md` - este plano (já criado)
- `backend/src/enums/ramo-empresa.ts` - enum `RamoEmpresa` (ALIMENTACAO, COMERCIO, SERVICOS, TECNOLOGIA, EDUCACAO, SAUDE, OUTRO)
- `backend/src/modules/usuario/usuario.service.ts` - método `editarEmpresa` com validação de perfil
- `backend/src/modules/usuario/usuario.controller.ts` - `PATCH /usuario/empresa` e `GET /usuario/:id/empresa`
- `backend/src/api/routes/usuario.route.ts` - rotas `PATCH /usuario/empresa` e `GET /usuario/:id/empresa`
- `frontend/src/lib/enums/ramo-empresa.ts` - enum `RamoEmpresa` para o frontend
- `frontend/src/components/app/editar-empresa-dialog.tsx` - diálogo de edição de ramo e sobre
- `frontend/src/components/app/resumo-empresa.tsx` - exibição do ramo e sobre no resumo público
- `frontend/src/components/app/sidebar-item-empresa.tsx` - item na sidebar para perfil Empresa

### Alterar:

- `backend/prisma/schema.prisma` - adicionar campos `ramo` e `sobre` opcionais em `User`
- `frontend/src/lib/mock/usuario.ts` - atualizar mocks (se houver)
- `docs/CHANGELOG_MIGRACAO.md` - entrada da 20A no topo
- `docs/especificacoes/SKILLHUB_SIDEBAR_E_DOMINIO.md` - atualizar sidebar com item Empresa

## 4. Testes e2e obrigatórios (20A)

- **Perfil Empresa**: cadastro de empresa com ramo e sobre; edição só para Empresa; outros perfis recebem 403
- **Público**: resumo público mostra ramo e sobre somente para perfil Empresa
- **Validação**: `ramo` inválido dá 400; `sobre` acima de 500 dá 400
- **Telas**: diálogo de edição de empresa, exibição no resumo público, item na sidebar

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

### 5. Total de testes esperados

- **Antes da 20A**: valor atual (depois da 19B)
- **Depois da 20A**: + novos testes (a serem definidos após implementação)

## 5. Riscos

- **Perfil Empresa confuso**: se Empresa e Cliente forem confundidos em validações
- **Campo `sobre` longo**: pode quebrar layout em telas menores
- **Sem admin**: não existe papel de administrador, então dados de empresa são estáticos (somente edição pelo próprio usuário Empresa)

## 6. Decisões em aberto (cada uma com a sua recomendação)

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| 1 | `ramo` é obrigatório ou opcional para Empresa? | Obrigatório / opcional | **Opicional** (pode ser preenchido depois no perfil); evita bloqueio no cadastro |
| 2 | Validação de `sobre` a 500 chars ou livre? | Livre / limitado a 500 | **Limitado a 500 chars** no service; evita layouts quebrados; conteúdo acima é truncado com aviso |
| 3 | Item na sidebar para Empresa? | Sim / só no perfil | **Sim, item próprio na sidebar** para consistência visual; evita que Empresa se perca no menu geral |

## 7. Observações

- O campo `ramo` é aditivo: não apaga nada do perfil existente; apenas complementa
- O campo `sobre` é opcional: se não preenchido, simplesmente não aparece no resumo
- A edição só é permitida pelo próprio usuário com perfil Empresa (validação no service)
- Sem cobrança, assinatura ou plano (regra que não muda: "Piloto gratuito")
- Sem ImpactScore ainda (Fase 22: usa média de avaliações e contagem de concluídos)

## 7. Observações que não consegui confirmar

- (Não verifyi `next build` junto com E2E devido à limitação de memória do WSL; rode separadamente)
- (Não rodei as 5 rodadas seguidas de E2E ainda - depende de levantar servidores)
- (Não verifiquei comparação byte a byte das telas a 375 e 1440px - depende de ambiente rodando)

--

Co-Authored-By: Claude <noreply@anthropic.com>