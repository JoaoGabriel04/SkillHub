# Passagem de bastão: Fases 19, 20 e 21 do SkillHub

> Escrito em 01/12/2026 para outra IA continuar o serviço. Leia inteiro antes de agir.
> Arquivo temporário na raiz porque o João Gabriel pediu. Apague quando as três fases estiverem mergeadas (a regra 12 da Fase 18 diz que `.md` novo não vai para a raiz).

## 1. Estado do projeto

- Repositório: **`~/projetos/skillhub`** (minúsculo, WSL Ubuntu; pelo Windows `\\wsl.localhost\ubuntu\home\gabriel\projetos\skillhub`). **`~/projetos/SkillHub` (S maiúsculo) é o repositório antigo, não mexa.**
- `main` em `8769df3`: o PR #20 (Fase 18C) foi mergeado em 01/12/2026. As Fases 18A, 18B e 18C estão na `main`. E2E: 378 testes.
- Fases que faltam, **nesta ordem**: **19** (Comunidade e Início reais), **20** (Papel Empresa e Dashboard-Empresa), **21** (SkillMatch v1). Cada uma tem documento próprio, escrito e **ainda não aprovado**:
  - `docs/especificacoes/SKILLHUB_COMUNIDADE_INICIO.md` (19A e 19B);
  - `docs/especificacoes/SKILLHUB_EMPRESA_DASHBOARD.md` (20A e 20B; só começa com a 19B mergeada);
  - `docs/especificacoes/SKILLHUB_SKILLMATCH_V1.md` (21A a 21E; ordem recomendada: 21B, 21A, 21C, 21D, 21E).
- Pendências conhecidas:
  - **O changelog da 18C na `main` ainda tem o texto `RODADAS_PENDENTES`** e "Status: Implementada, PR a abrir" (a outra IA mergeou sem preencher). Corrija num PR de docs pequeno, com o que o João confirmar sobre as rodadas de E2E (não invente número).
  - A branch **`feat/painel-indicadores`** (commit `678ce5b`) tem um painel mínimo de indicadores ("Fase 22A") escrito fora do plano. **O E2E dela nunca rodou.** Só avance com a decisão do João.
  - O arquivo `SKILLHUB_DECISOES_SKILLMATCH_IMPACTSCORE.md`, na raiz, é do João e **não está versionado**: não commite nem apague. As decisões marcadas **[orientador]** nos documentos dependem das respostas dele.

## 2. Como se trabalha (não pule)

- O **João Gabriel Castro Silva** (`JoaoGabriel04`) faz o merge de cada PR. **Nunca faça merge.** Fala português do Brasil, prefere texto natural **sem travessão** (use vírgula), sem emojis na interface, SWR para GET (não TanStack Query), tokens semânticos de cor, ícones Lucide ou FontAwesome.
- **Gate por subfase:** (1) leia o documento da fase; (2) confira o repositório; (3) escreva só `docs/planos/PLANO_<fase>.md` (por exemplo `PLANO_19A.md`) e **pare**; (4) só implemente depois de o João dizer "aprovado" (com as decisões ajustadas); (5) implemente, rode tudo, escreva a entrada no `docs/CHANGELOG_MIGRACAO.md`; (6) **um PR por subfase**, branch própria a partir da `main` atualizada.
- **Antes de cada subfase:** `git fetch`, `git switch main`, `git merge --ff-only origin/main`. Crie a branch (`feat/<nome>`) a partir daí. Use `git branch --unset-upstream` se o Git ligar a branch nova à `main`.
- **Verificações obrigatórias antes de abrir o PR:** `prisma migrate status`, `tsc --noEmit` (front e back), `eslint`, `next build`, `check:cores`, `check:contrast`, `check:creditos`, `check:estoque` e `./e2e/run.sh` **5 vezes seguidas sem nenhuma falha**, com o total antes e depois. As telas que não deviam mudar têm de ficar idênticas byte a byte a 375 e 1440 px, nos dois temas. Se uma rodada cair por rede, ela não conta; relate. Se cair por código, corrija e **recomece a contagem**.
- Relate sempre o que **não** foi verificado.

## 3. Ambiente (armadilhas que já custaram tempo)

- **O João mandou fechar os servidores.** Pergunte antes de subir o docker. Depois: `cd ~/projetos/skillhub && docker compose up -d --build -V`. Containers de outros projetos (`ifome-db`, `sitesaude_db`) **não são do SkillHub: não pare nem apague.**
- Pelo Git Bash do Windows use `wsl.exe -d Ubuntu -- bash -lc '...'` e **comece com `source ~/.nvm/nvm.sh`** (sem isso não há Node). `$?` e variáveis dentro dessas aspas saem mutiladas: use `cmd && echo ok || echo falhou`, ou escreva um `.sh` e rode `MSYS_NO_PATHCONV=1 wsl.exe -d Ubuntu -- bash /mnt/c/...`.
- `prisma migrate dev` exige terminal interativo. Truque: `yes y | script -qec "docker compose exec backend npx prisma migrate dev --name <nome>" /dev/null`. Depois: `docker compose exec -T backend chown -R 1000:1000 prisma/migrations` (a migration nasce com dono `root` e trava a troca de branch).
- Gere o Prisma Client **também no host** (`cd backend && npx prisma generate`) antes do `tsc` do host.
- Memória curta: o WSL usa ~7 GB e o Windows ficou com ~200 MB livres; `wsl.exe` chegou a dar `WSAETIMEDOUT`. **Não rode `next build`, E2E e outras coisas pesadas juntos.**
- O container do backend perde a conexão com o Cloudinary de vez em quando (timeouts, `ECONNREFUSED`); isso derruba o E2E num teste de upload. Um aviso de LCP de imagem do Unsplash em `/produtos` também oscila por rede. Repita a rodada e relate.
- Para parar um E2E: `pkill -TERM -f "e2e/run.sh"` (o cleanup roda no trap); depois confira que não sobrou usuário `e2e.%` no banco.

## 4. Prompt pronto para o Claude Code (uma subfase por vez)

> Leia `HANDOFF_FASES_19_A_21.md` e o documento da fase em `docs/especificacoes/`. Confira o repositório (`main` atualizada) e **entregue só `docs/planos/PLANO_<fase>.md`, sem escrever código, migration nem dependência, e pare**. O plano precisa trazer: o estado real conferido (com as diferenças em relação ao documento), o desenho, a lista de arquivos, os testes e2e, os riscos, e a lista das decisões em aberto com a sua recomendação. Aponte tudo o que o documento disser e o código contradisser.

Substitua `<fase>` por `19A`, `19B`, `20A`, `20B`, `21A`... Só implemente depois do "aprovado" do João.

## 5. O que fazer agora (em ordem)

1. Perguntar ao João se pode subir os servidores e se ele aprova começar pela **19A** (ou se há outra prioridade).
2. Corrigir o changelog da 18C (Seção 1) num PR de docs.
3. Rodar o prompt da Seção 4 para a 19A. Esperar o "aprovado".
4. Implementar a 19A, abrir o PR, esperar o merge. Repetir a 19B, 20A, 20B e a ordem da Fase 21.
5. A cada PR mergeado, atualizar a Seção 4 (estado atual) e a Seção 8 (roadmap) do `SKILLHUB_CONTEXTO_GERAL.md` (`C:\Users\MicroTec\Downloads\SKILLHUB_CONTEXTO_GERAL.md`) com uma linha no registro de atualizações.

## 6. Riscos que o João precisa conhecer (estão nos documentos)

- **Menores de idade:** o público é jovem e "Cliente" pode ser menor. Listar colaboradores (19B e 20B) expõe nome, foto, qualidades e cidade. Levar ao orientador antes do piloto. Não é assessoria jurídica.
- **Sem moderação:** não existe papel de administrador. A Comunidade (19A) sai só com limite diário e sem denúncia.
- **SkillMatch:** a 21A depende da resposta do orientador sobre lista padronizada de habilidades e a 21E, da definição de "recomendação relevante" (80% de precisão). Sem isso, a 21B (registro) é a única que pode começar sem esperar.

## 7. Depois

Quando as fases forem mergeadas, o João volta ao Claude (esta conversa) para montar os slides da reunião semanal com resultado funcionando. Traga: os links dos PRs, o total do E2E antes e depois, e o que não foi verificado.
