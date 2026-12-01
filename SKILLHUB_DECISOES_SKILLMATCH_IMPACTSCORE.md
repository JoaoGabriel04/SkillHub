# SkillHub: decisões de pesquisa para o SkillMatch v1 e o ImpactScore

Documento de decisão, **sem código**. Serve para o Gabriel levar ao professor orientador antes das Fases 21 e 22. Cada decisão traz as opções, o que o sistema já tem, o que falta e uma recomendação. O Claude Code **não deve implementar nada daqui** até os planos de cada fase serem aprovados.

Base: proposta PIBITI (objetivos 1, 2 e 4, tabela de KPIs e KPRs) e o estado do repositório em 3/11/2026 (Fases 16 e 17 concluídas, Fase 18 em planejamento).

---

## 1. O que o piloto precisa medir, e o que já existe

| Indicador (meta do piloto) | Dado necessário | Situação hoje |
|---|---|---|
| Cadastro de talentos (100/mês) e de MPEs e clientes (50/mês) | `User.createdAt` e `perfil` | Pronto |
| Volume de transações (200/mês, serviços e produtos concluídos) | Serviços concluídos (`concluidoEm`) e, depois da 18, pedidos concluídos | Serviços prontos, produtos na Fase 18 |
| Retenção de talentos (60% com mais de 3 transações) | Contagem de concluídos por talento | Derivável hoje |
| Latência de contratação (menos de 48 horas) | `aceitoEm` menos `createdAt` | Pronto para serviços |
| Média do ImpactScore (acima de 3,5, escala de 1 a 5) | Fórmula do índice | **Falta definir** |
| Coeficiente de confiança (correlação acima de 0,7 entre ImpactScore e satisfação do cliente) | Medida de satisfação independente do índice | **Falta definir** (ver 3.4) |
| Precisão do SkillMatch (80% de recomendações relevantes) | Definição de "relevante" e registro do que foi recomendado | **Falta definir e instrumentar** |
| Geração de renda (R$ 5.000/mês) | Relação entre crédito e real | **Falta definir** (ver 4.1) |
| Construção de portfólio (500 itens/mês) | Um "item de portfólio" | **Não existe funcionalidade nem modelo** (ver 4.2) |

Duas lacunas pedem atenção antes de qualquer algoritmo: **não há papel de administrador** (o painel de KPIs precisa de alguém autorizado a ver dados agregados) e **não há registro do que o sistema mostra** aos usuários (sem ele, não se calcula precisão nem se faz teste A/B).

---

## 2. Ordem sugerida das próximas fases

A ordem do roadmap atual é 18, 19, 20, 21, 22. Como o SkillMatch e o ImpactScore dependem de dados acumulados e de registro de eventos, sugiro **discutir esta alternativa**:

1. **18** Produtos (já planejada).
2. **Registro de eventos e painel mínimo de KPIs** (papel de administrador, indicadores que já são deriváveis). É barato e começa a gerar série histórica.
3. **ImpactScore v1** (depende só de dados que já existem).
4. **SkillMatch v1**, já com registro de recomendações para medir precisão e rodar A/B.
5. **19 e 20** (Comunidade, Início e Empresa) em paralelo ou depois.

Motivo: a pesquisa precisa de tempo de coleta, e cada semana sem registro de eventos é uma semana de dados perdida para a análise.

---

## 3. ImpactScore

### 3.1 Dados disponíveis por talento

Nota média (1 a 5), número de avaliações, comentários textuais, pedidos concluídos e cancelados, prazo prometido x entrega, datas de aceite e conclusão, candidaturas feitas e aceitas, clientes distintos e recorrentes, valores recebidos.

### 3.2 Dimensões candidatas

| Dimensão | Fonte | Risco |
|---|---|---|
| **Qualidade** | Média das notas recebidas | Poucos dados no início; nota inflada ("só 5 estrelas") |
| **Confiabilidade** | Concluídos sobre aceitos (descontando cancelamentos) | Cancelamento pode não ser culpa do talento |
| **Agilidade** | Entrega em relação ao prazo, e tempo de resposta a candidaturas | Nem todo pedido tem prazo |
| **Experiência** | Número de concluídos, em escala logarítmica | Favorece quem entrou antes |
| **Recorrência** | Clientes que contrataram de novo | Exige volume que o piloto pode não ter |

### 3.3 Decisões

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| D1 | Dimensões da v1 | As 5 / só Qualidade, Confiabilidade e Agilidade | **3 dimensões na v1** (Qualidade, Confiabilidade, Agilidade), para sobrar espaço de ajuste |
| D2 | Pesos iniciais | Iguais / escolhidos pelo orientador | **Iguais**, tratados como ponto de partida, a proposta já prevê "experimentos controlados para ajuste dos pesos" |
| D3 | Poucos dados | Mostrar a nota crua / suavizar | **Suavização bayesiana** (puxa para a média geral quando há poucas avaliações) e rótulo "novo talento" abaixo de 3 avaliações |
| D4 | Versionamento | Recalcular sempre / guardar versão da fórmula e foto diária | **Guardar a versão da fórmula e uma foto periódica**, para comparar versões em teste A/B e ter série temporal |
| D5 | Quem recebe o índice | Só talentos / todos | **Só talentos** (como diz o indicador); clientes seguem apenas com a média das avaliações |
| D6 | Transparência | Mostrar o índice a todos / só ao dono | **Dono vê o índice e o detalhamento; os outros veem o resultado** |
| D7 | Comentários textuais | Ignorar / análise de sentimento | **Fora da v1.** Os comentários já são guardados para a análise de PLN prevista na proposta. |

### 3.4 Atenção metodológica: circularidade do coeficiente de confiança

A meta é uma **correlação acima de 0,7 entre o ImpactScore e a satisfação do cliente**. Se o índice usa a nota média e a "satisfação" é essa mesma nota, a correlação sai alta por construção, e não prova nada.

Opções:

- **Validade preditiva (recomendada):** correlacionar o ImpactScore que o talento tinha **antes** de um serviço com a nota que o cliente dá **nesse serviço**. Não exige tela nova e mede se o índice antecipa a satisfação.
- Pergunta de satisfação separada no fim do serviço (mais fiel, mas adiciona uma tela e uma nota a mais).
- Excluir a Qualidade do índice na análise de correlação (perde a dimensão mais óbvia).

Esta decisão precisa ser do orientador, porque define como o resultado será defendido.

---

## 4. Pontos que dependem de decisão externa

### 4.1 Relação entre crédito e real

A meta de renda é em reais, e a plataforma opera em créditos. Premissa recomendada para o piloto: **1 crédito = R$ 1,00**, usada **somente** no cálculo do indicador. Alternativas: outra taxa fixa, ou reportar a renda em créditos e converter só no relatório. Também decide como o preço dos produtos será pensado (Fase 18).

### 4.2 Portfólio de impacto

A meta de 500 itens por mês não tem nenhuma funcionalidade correspondente. Perguntas: o que é um item (serviço concluído exibido no perfil, certificado, projeto anexado)? Entra automaticamente (cada serviço concluído vira item) ou o talento cadastra? Se for automático, a meta quase se cumpre sozinha com 200 transações, o que talvez não seja o que se quer medir.

---

## 5. SkillMatch v1

### 5.1 Dados disponíveis e lacunas

| Componente da proposta | O que existe | O que falta |
|---|---|---|
| Filtragem por conteúdo | `competencias` do perfil (texto livre), categoria e descrição do pedido | Os pedidos não têm "habilidades exigidas"; as competências são texto livre, sem padronização |
| Filtragem colaborativa | Histórico de candidaturas, aceites, conclusões e notas | Com poucos usuários no piloto, a matriz é muito esparsa (partida a frio) |
| Geofencing | `cidade`, `bairro` e `cep` | Sem latitude e longitude; calcular distância exige geocodificação externa |

### 5.2 Decisões

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| D8 | Vocabulário de habilidades | Texto livre com normalização / lista padronizada por categoria | **Lista padronizada por categoria, com opção "outra"**; texto livre sem padrão torna a similaridade pouco confiável |
| D9 | Habilidades no pedido | Autor informa ao publicar / extrair da descrição | **Autor escolhe da lista ao publicar** (simples e mensurável) |
| D10 | Geofencing | Mesma cidade / mesmo bairro / distância por CEP | **Cidade e bairro na v1**; distância por CEP numa v1.1, se houver orçamento para geocodificação |
| D11 | Componente colaborativo | Na v1 / na v2 | **Na v2.** Na v1, conteúdo mais localização. O ganho do colaborativo só aparece com volume. Isso também dá uma comparação A/B natural entre versões. |
| D12 | "Recomendação relevante" (precisão de 80%) | Implícito (candidatou-se ou foi aceito) / explícito (botão "não é para mim") / os dois | **Os dois**: o implícito dá volume e o explícito dá o rótulo negativo |
| D13 | Registro do que foi mostrado | Não registrar / registrar recomendação, posição, versão e ação | **Registrar**, com a versão do algoritmo e o grupo do teste A/B. É a base da precisão, da latência por versão e dos testes. |
| D14 | Onde aparece | Início ("serviços na sua área") e lista de candidatos para o autor | **Os dois**, começando por "serviços recomendados" para o talento |
| D15 | Grupos de teste A/B | Aleatório por usuário / manual | **Aleatório por usuário, fixo**, para o mesmo usuário não alternar de versão |

---

## 6. Perguntas objetivas para o professor

1. Posso adotar **1 crédito = R$ 1** apenas para o indicador de renda?
2. O ImpactScore v1 pode ter **três dimensões** (Qualidade, Confiabilidade, Agilidade) com pesos iguais, ajustados depois?
3. Para o coeficiente de confiança, aceita-se a **validade preditiva** (índice antes do serviço x nota depois), para evitar a circularidade?
4. O SkillMatch v1 pode ser **conteúdo mais localização (cidade e bairro)**, deixando o colaborativo para a v2?
5. A **lista padronizada de habilidades por categoria** é aceitável, ou o orientador prefere texto livre com processamento de linguagem?
6. Como definir "recomendação relevante": **implícito, explícito ou os dois**?
7. O que conta como **item de portfólio**, e entra automaticamente?
8. Podemos antecipar o **registro de eventos e o painel mínimo de KPIs** para começar a coletar dados já?
9. Quem pode ver o painel de KPIs (**papel de administrador**)? Só o pesquisador, ou também o orientador?
10. Qual o tamanho mínimo de usuários e de transações para a análise estatística ser considerada válida?

---

## 7. O que muda no sistema quando as decisões saírem

- Novo papel de administrador e acesso restrito aos indicadores.
- Tabela de eventos (visualização, recomendação, clique, candidatura) com versão do algoritmo e grupo A/B.
- Campo estruturado de habilidades no perfil e no pedido (D8 e D9).
- Tabela de fotos do ImpactScore com versão da fórmula.
- Telas: painel de KPIs, detalhamento do índice no Perfil, "serviços recomendados" e o botão de feedback da recomendação.

Cada item vira um plano próprio, no mesmo modelo de gate de aprovação das fases anteriores.
