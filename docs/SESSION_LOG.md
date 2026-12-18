# FORMARE — Histórico de sessões

Os registros seguem a ordem das atividades e distinguem sessões conhecidas de fatos recuperados pelo GitHub. Use datas ISO e acrescente retificações posteriores com referência ao registro original.

## Histórico técnico recuperado

| Data | Evidência | Fatos recuperados |
| --- | --- | --- |
| 2025-11-11 | [`c9583fe`](https://github.com/Sallmonella0/Formatador-texto/commit/c9583fe), [`b013b95`](https://github.com/Sallmonella0/Formatador-texto/commit/b013b95), [`217b00c`](https://github.com/Sallmonella0/Formatador-texto/commit/217b00c) | Três commits iniciais na ancestralidade de `main`. As mensagens são genéricas. Solicitações, justificativas e validações dessas atividades são desconhecidas. |
| 2026-12-16 | [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) · [`6f95d2b`](https://github.com/Sallmonella0/Formatador-texto/commit/6f95d2b90d7d100fe29555e070276187c5fc0cfd) | Integração da remoção do Gemini, leitura e classificação locais, correção de paginação, preservação textual, testes, CSS local e GitHub Actions. Sucesso no [PR](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49812062317) e [após integração](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49814972906). |
| 2026-12-16 | [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2) · [`1875ba3`](https://github.com/Sallmonella0/Formatador-texto/commit/1875ba3fb55a34a8294113dfbb9c521822ccdc6f) | Inclusão de `AGENTS.md` como única alteração posterior ao PR #1 na base auditada. Sucesso no [PR](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49815099087) e [na main](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49815192393). |

Antes da criação desta documentação, a consulta ao GitHub encontrou apenas `main` no remoto, os dois PRs encerrados e integrados, nenhuma issue independente, nenhuma release e nenhuma tag remota. O checkout local continha `work`, `chore/configurar-ci` e `docs/fluxo-de-pull-requests`. As branches locais foram preservadas. O histórico completo de conversas ou sessões anteriores não estava disponível.

### SESSION-0001 — Auditoria técnica da main

- Data: 2026-12-16
- Versão relacionada: `1.0.0`, com avaliação do roadmap até `1.5`
- Responsável ou agente, quando conhecido: Codex
- Branch: `main` na revisão `1875ba3`, em cópia isolada de leitura e testes
- Pull Request: nenhum nesta sessão. PR #1 e PR #2 serviram como fontes
- Estado: concluída

#### Solicitação

Auditar a arquitetura, DOCX, testes, CI, segurança, interface e prontidão para o roadmap, com arquivos do projeto em modo de leitura.

#### Contexto inicial

A `main` estava um commit à frente da integração do PR #1. O commit seguinte acrescentava apenas `AGENTS.md`. O checkout original estava em `docs/fluxo-de-pull-requests`.

#### Atividades realizadas

Inspeção do código, do lockfile, do workflow e do ruleset. Validação do processamento com documentos fictícios, inspeção das partes do DOCX, testes no Chromium e checagem de paginação no LibreOffice. Consulta ao estado da `main` e da CI no GitHub.

#### Arquivos alterados

Nenhum arquivo do repositório. Os 56 arquivos versionados da cópia foram conferidos contra o commit de referência ao final.

#### Decisões tomadas

Usar o commit exato da `main` para a validação e preservar o checkout. Distinguir achados confirmados de riscos e recomendações. As sugestões para o produto ficaram pendentes de autorização.

#### Problemas encontrados

Perda de estrutura do DOCX, saída binária variável, problemas de acessibilidade e largura, ausência de limites explícitos para trabalho descompactado, escuta ampla, CORS aberto e dívida de testes e artefatos. Os detalhes, as evidências e a severidade estão em [problemas conhecidos](KNOWN_ISSUES.md).

#### Soluções adotadas

As verificações foram feitas fora do checkout original e com documentos sintéticos. A auditoria não incluiu correções do produto.

#### Validação

- Node.js `24.22.3` e npm `11.19.1`. `npm ci`, `npm run lint` e `npm start` passaram. `npm test` teve **27 aprovados, 0 reprovados e 0 ignorados**.
- Cobertura medida no backend: `97,56%` de linhas, `92,59%` de ramos e `95,00%` de funções. A medição não incluiu o JavaScript do navegador.
- `npm audit` retornou zero avisos. CSS regenerado idêntico ao arquivo versionado, com aviso sobre a base `caniuse-lite`.
- Chromium baixou ABNT, APA e Personalizado com requisições externas bloqueadas. LibreOffice confirmou as duas seções e o número 2 no corpo das amostras simples, com substituição de fontes.
- O [job `formatador-docx` da main](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49815192393) foi concluído com sucesso.

#### Pendências

Verificar fidelidade em outros editores e arquivos complexos em tarefas futuras. Avaliar os itens de recursos e implantação antes de aceitar cargas compartilhadas. O resultado de `npm audit` se limita aos avisos do registro consultado.

#### Próximos passos

Registrar os achados no repositório, explicitar as dependências entre versões e manter a v1.1 pendente de autorização.

#### Referências

[Commit auditado](https://github.com/Sallmonella0/Formatador-texto/commit/1875ba3fb55a34a8294113dfbb9c521822ccdc6f) · [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) · [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2) · [Roadmap](../ROADMAP.md)

### SESSION-0002 — Memória técnica persistente

- Data: 2026-12-16
- Versão relacionada: `1.0.0`, documentação ainda não lançada
- Responsável ou agente, quando conhecido: Codex
- Branch: `docs/persistent-project-context`
- Pull Request: [#3](https://github.com/Sallmonella0/Formatador-texto/pull/3)
- Estado: documentação concluída e validada localmente. A revisão e a integração são acompanhadas pelo PR

#### Solicitação

Consolidar a memória técnica do FORMARE para futuras sessões autorizadas no Codex e no projeto FREELA do ChatGPT, usando a auditoria já concluída e fontes verificáveis.

#### Contexto inicial

O `AGENTS.md` já descrevia o fluxo de desenvolvimento. A referência remota da `main` estava em `1875ba3`. A consulta inicial confirmou dois PRs integrados e sucesso das respectivas execuções da CI. O `package.json` declarava `1.0.0` e ainda não havia documentação equivalente na árvore.

#### Atividades realizadas

Leitura das instruções, estado do Git, histórico, PRs, issues, execuções de CI, manifesto e lockfile. Criação da documentação de continuidade, com referências ao código, ao histórico consultado e aos resultados validados da auditoria.

#### Arquivos alterados

Atualizado [`AGENTS.md`](../AGENTS.md). Criados [`ROADMAP.md`](../ROADMAP.md), [`CHANGELOG.md`](../CHANGELOG.md), [`CONTEXT.md`](CONTEXT.md), [`DECISIONS.md`](DECISIONS.md), [`SESSION_LOG.md`](SESSION_LOG.md), [`TODO.md`](TODO.md) e [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md).

#### Decisões tomadas

Registrar FORMARE como identidade planejada e manter este trabalho na base 1.0. Versionar as instruções de continuidade, preservar as regras originais de integração e distinguir implementação observada, requisitos aprovados e recomendações. [ADR-0005](DECISIONS.md#adr-0005--adotar-a-identidade-formare-na-v11) · [ADR-0006](DECISIONS.md#adr-0006--versionar-o-contexto-de-continuidade-no-repositório)

#### Problemas encontrados

Os commits iniciais não explicam as decisões de produto, e relatórios de outras sessões não estavam disponíveis. Há diferença entre a permissão padrão de Auto-merge prevista no `AGENTS.md` e a restrição de merge automático da tarefa. [KI-009](KNOWN_ISSUES.md#ki-009--divergência-no-fluxo-de-auto-merge)

#### Soluções adotadas

Criado um worktree isolado a partir da `main` verificada. O histórico foi reconstruído apenas com evidências acessíveis, e a estrutura original de integração foi mantida. A política de importação abaixo permite preencher lacunas com relatórios autorizados.

#### Validação

- Node.js `24.22.3` e npm `11.19.1`. `npm ci` e `npm run lint` passaram. `npm test` teve **27 aprovados, 0 reprovados e 0 ignorados**.
- Verificados os links relativos e suas âncoras, a consistência com a base citada e o escopo exclusivo dos oito arquivos Markdown. O conteúdo original do `AGENTS.md` foi preservado byte a byte. A revisão de privacidade não encontrou dados confidenciais nos textos.
- A [auditoria anterior](#session-0001--auditoria-técnica-da-main) preserva os resultados da base funcional. Consulte o check `formatador-docx` no PR desta sessão para a validação remota.

#### Pendências

Fatos de sessões anteriores permanecem pendentes de relatórios fornecidos e deduplicados. A identidade visual e os demais trabalhos da v1.1 aguardam autorização. O estado de integração e os checks desta entrega ficam registrados no PR #3.

#### Próximos passos

Abrir uma nova tarefa da v1.1 quando autorizada. Começar pelo fluxo de upload acessível e pela documentação de uso sem alterar o contrato do DOCX.

#### Referências

[Contexto](CONTEXT.md) · [Tarefas](TODO.md) · [Registro do fluxo](../AGENTS.md) · [Ruleset da main](https://github.com/Sallmonella0/Formatador-texto/rules/29701486)

### SESSION-0003 — Complementação da memória técnica

- Data: 2026-12-16
- Versão relacionada: planejamento da `1.0.1` à `1.5`
- Responsável ou agente, quando conhecido: Codex
- Branch: `docs/technical-stabilization-roadmap`
- Pull Request: [revisão desta branch](https://github.com/Sallmonella0/Formatador-texto/pulls?q=is%3Apr+head%3Adocs%2Ftechnical-stabilization-roadmap)
- Estado: revisão documental concluída e validada localmente. O PR registra o estado da integração

#### Solicitação

Conferir o registro dos achados da auditoria e complementar o planejamento. Inserir uma etapa técnica antes da v1.1 e distribuir as recomendações nas versões previstas.

#### Contexto inicial

A memória técnica estava integrada na `main` em [`eea7368`](https://github.com/Sallmonella0/Formatador-texto/commit/eea736845c6301d7e53952b40ac50392f53af8a0), pelo [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3). A consulta ao GitHub não encontrou PR documental aberto. O backlog já citava expansão do DOCX, concorrência, CORS e privacidade como sugestões, sem uma etapa de estabilização própria.

#### Atividades realizadas

Comparação dos registros existentes com a [auditoria anterior](#session-0001--auditoria-técnica-da-main). Complementação dos critérios da v1.1 e das recomendações arquiteturais da v1.2 à v1.5, preservando os registros de problemas e tarefas.

#### Arquivos alterados

[`ROADMAP.md`](../ROADMAP.md), [`CONTEXT.md`](CONTEXT.md), [`TODO.md`](TODO.md), [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) e [`SESSION_LOG.md`](SESSION_LOG.md).

#### Decisões tomadas

Registrar a v1.0.1 como etapa planejada anterior à v1.1 e promover T-007 e T-008 a requisitos dessa etapa. Manter as alternativas de implementação da v1.2 à v1.5 em avaliação no roadmap.

#### Problemas encontrados

Os riscos de recursos e privacidade já estavam registrados. Faltavam critérios explícitos para falhas e liberação de recursos, avisos de perda no fluxo de upload e alguns detalhes do acoplamento dos perfis e da renderização. A inspeção também confirmou a ausência de README e arquivo de licença na árvore auditada.

#### Soluções adotadas

Atualizados os registros existentes, mantendo seus identificadores e as evidências da auditoria. As lacunas foram incorporadas aos critérios e às dependências das versões, sem repetir a execução da auditoria completa.

#### Validação

Node.js `24.22.3` e npm `11.19.1`. `npm ci` e `npm run lint` passaram. `npm test` teve **27 aprovados, 0 reprovados e 0 ignorados**. O diff foi conferido quanto a escopo documental, links relativos e âncoras. O resultado remoto consta no PR desta sessão.

#### Pendências

Limites e políticas da v1.0.1 aguardam medição e implementação autorizada. As estratégias de preservação estrutural, determinismo binário e renderização permanecem como avaliações planejadas.

#### Próximos passos

Quando autorizada a v1.0.1, definir e testar os limites de recursos e validar a política de acesso e privacidade do fluxo DOCX.

#### Referências

[Roadmap da v1.0.1](../ROADMAP.md#101--estabilização-técnica) · [Tarefas](TODO.md#pendentes) · [Problemas conhecidos](KNOWN_ISSUES.md)

### SESSION-0004 — Estabilização técnica

- Data: 2026-12-16
- Versão: 1.0.1
- Branch: `fix/v1.0.1-technical-stabilization`, sobre `21f4273` do [PR #4](https://github.com/Sallmonella0/Formatador-texto/pull/4).
- Estado: implementação validada localmente. O PR da branch registra a CI e a integração.

#### Solicitação e contexto

Atender T-007 e T-008 no modo individual. Checkout inicial limpo, branches anteriores preservadas. Apenas main no remoto, quatro PRs integrados e [CI da base aprovada](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49879329637).

#### Atividades e decisões

Medição com amostras sintéticas, limites centralizados, multipart limitado, validação sequencial e processo descartável. Política de loopback e privacidade, tratamento de erros no servidor e no download. Atualizados manifesto, lockfile, servidor, script da página e memória técnica. Acrescentados limites.js, upload.js, isolamento.js, pacote.js, trabalho.js, fixture de bloqueio, testes de integração e unidade. [ADR-0007 e ADR-0008](DECISIONS.md#adr-0007--limitar-um-pedido-de-cada-vez-no-servidor-individual)

#### Problemas e soluções

A recusa antecipada com fechamento imediato podia interromper a escrita do cliente antes da leitura do erro. O servidor descarta o restante sem armazená-lo, com prazo de um segundo. A suíte verifica a recuperação após interrupção, expiração, erro de geração e saída inesperada do processo. Confere o encerramento pelo PID e pelo canal de comunicação.

#### Validação

- Node 24.22.3, npm ci, lint, npm test com 52 aprovados (27 originais e 25 novos), zero falhas ou ignorados. npm audit sem avisos. npm start verificado por HTTP, escuta em 127.0.0.1:3001 e origem externa recusada.
- `node --test --experimental-test-coverage --test-coverage-include='*.js'` mediu os oito módulos de backend, sem interface, fixtures ou dependências. 98,97% de linhas, 93,27% de ramos e 92,73% de funções nesta execução. A referência foi 97,56%, 92,59% e 95,00%. O novo conjunto inclui callbacks defensivos e de cancelamento. A inicialização direta foi exercitada fora da medição. Os caminhos de erro e o momento do cancelamento podem variar entre execuções.
- [Testes HTTP](../tests/integration/limites.test.js) e [testes do processamento](../tests/unit/trabalho.test.js). KI-006 e KI-007 resolvidos no escopo individual.

#### Pendências e próximos passos

RSS amostrado, sem garantia de teto global rígido. Permanecem as perdas estruturais da reconstrução, as limitações de perfis e a necessidade de testar a interface no navegador. Aguardar autorização para v1.1. Sem tag ou release.

### SESSION-0005 — FORMARE 1.1.0

- Data: 2026-12-16
- Branch: `feat/formare-v1.1.0`, sobre `aa23486` do [PR #5](https://github.com/Sallmonella0/Formatador-texto/pull/5).
- Estado: implementação com validação local. A [consulta do PR da branch](https://github.com/Sallmonella0/Formatador-texto/pulls?q=is%3Apr+head%3Afeat%2Fformare-v1.1.0) registra a situação da integração.

#### Atividades e decisões

Atualizada a marca para FORMARE e implementado o fluxo responsivo com quatro etapas, upload acessível, favoritos, preferências de tema e densidade, dados de capa e exportação. Mantido o modelo local da 1.0.1 e organizado o adaptador HTTP, com consulta pública do limite e política de conteúdo. Removidos 37 artefatos gerados de `.next` e o favicon vazio. Acrescentados Playwright como dependência de desenvolvimento, verificação de CSS, documentação, capturas e dez exemplos fictícios. [ADR-0009](DECISIONS.md#adr-0009--adotar-o-fluxo-de-quatro-etapas-em-um-servidor-local)

#### Validação

- Base 1.0.1 confirmada em Node.js 24.22.3. Instalação limpa, lint, 52 testes e upload e download via servidor iniciado por `npm start` passaram.
- Na 1.1.0 passaram instalação limpa, lint, 53 testes Node.js, build com CSS idêntico, inicialização HTTP em loopback e 11 testes de navegador em Chromium. As capturas foram geradas e inspecionadas em desktop e emulação de celular. [Evidências e comandos](testing.md)
- `npm audit` retornou zero vulnerabilidades no registro consultado. O CDN de binários do Playwright foi bloqueado neste ambiente. Firefox e WebKit permanecem sem execução local.

#### Pendências

As perdas estruturais do DOCX reconstruído e os perfis parciais seguem documentados. A personalização do roadmap depende de uma nova tarefa. [Limitações](limitations.md) · [Roadmap](../ROADMAP.md)

### SESSION-0006 — FORMARE 1.2.0

- Data: 2026-12-16
- Branch: `feat/formare-v1.2.0`, sobre `ba1c7a2` do [PR #6](https://github.com/Sallmonella0/Formatador-texto/pull/6).
- Estado: implementação local na branch. O PR registra a CI e a situação da integração. [Consulta do PR da branch](https://github.com/Sallmonella0/Formatador-texto/pulls?q=is%3Apr+head%3Afeat%2Fformare-v1.2.0)

#### Contexto inicial

A `main` estava na 1.1.0 e a consulta aos PRs e branches remotos não encontrou uma implementação equivalente. O trabalho usou um worktree isolado, preservando o checkout anterior. A proteção vigente confirmou `formatador-docx` como verificação obrigatória para `main`. [Ruleset](https://github.com/Sallmonella0/Formatador-texto/rules/29701486)

#### Atividades e decisões

T-010 e T-011 abrangem a configuração versionada, a organização do gerador, os perfis locais, a paginação e a equivalência entre exportações. O caminho moderno omite elementos iniciais vazios. O caminho legado mantém o comportamento anterior de capa, numeração e opções HTTP. O editor mantém a identidade FORMARE e a navegação em quatro etapas. Perfis salvos podem ser consultados antes da seleção de um DOCX. O documento e os dados de sessão ficam fora dos perfis locais e dos arquivos JSON de perfil. [API](api.md) · [Perfis](perfis.md) · [Decisões](DECISIONS.md#adr-0010--separar-configuração-reutilizável-dos-dados-de-exportação)

#### Validação

- Referência inicial em Node.js 24.22.3. Passaram 53 testes Node.js, 11 do Chromium e a verificação de paridade do CSS. Os testes de referência registraram o espaçamento, o cabeçalho e a abertura da seção de corpo dos três perfis legados antes da alteração do gerador. [Testes legados](../tests/unit/estilos-v12.test.js)
- A amostra sintética de irrigação verificou 52 blocos em ordem, incluindo as 24 células, e a hierarquia `Heading1`, `Heading2` e `Heading3`. Duas exportações HTTP tiveram equivalência nas partes OOXML após normalizar os dois horários de geração. [Fixture](../tests/fixtures/irrigacao.js) · [Testes HTTP da amostra](../tests/integration/irrigacao.test.js)
- LibreOfficeDev 26.8.0.0.alpha0 confirmou 1, 2, 2 e 3 páginas para corpo sozinho, folha de rosto com corpo, capa com corpo e as duas folhas com corpo. Com as duas folhas ativadas e os campos vazios, o documento teve uma página. A numeração iniciada em 3 com primeira página oculta continuou em 4 e 5. Ofício em paisagem mediu 936 × 612 pt e exibiu o campo PAGE com valor 7 no cabeçalho da amostra. [Testes de seções no OOXML](../tests/unit/secoesDocx.test.js)
- Passaram 95 testes Node.js, 18 Chromium, instalação limpa, lint, cobertura, build com paridade do CSS e inicialização HTTP em loopback. Firefox e WebKit foram bloqueados pela falta dos binários após HTTP 403 na instalação. As capturas de desktop e celular usam o aplicativo real. O resultado da CI é associado ao SHA do PR. [Validação da 1.2.0](testing.md#validação-da-120)

#### Limitações e pendências

A reconstrução preserva texto no escopo testado. Tabelas, listas automáticas, ênfase original e quebras de página explícitas continuam casos de preservação estrutural, assim como mídias, equações, links, estilos locais, seções, cabeçalhos, rodapés e notas vinculadas. A amostra tipográfica do editor usa texto fictício. A renderização completa depende do editor de destino. O trabalho desta sessão termina na 1.2.0. [Limitações](limitations.md) · [Roadmap](../ROADMAP.md#13--preservação-documental)

### SESSION-0007 — FORMARE 1.3.0

- **Data e base.** 2026-12-17, branch `feat/formare-v1.3.0`, sobre `4639bd3` da [1.2.0](https://github.com/Sallmonella0/Formatador-texto/pull/7). Checkout inicial limpo. A consulta inicial confirmou o check obrigatório `formatador-docx` e nenhuma outra implementação aberta. [PR e CI da branch](https://github.com/Sallmonella0/Formatador-texto/pulls?q=is%3Apr+head%3Afeat%2Fformare-v1.3.0)
- **T-012 e KI-003.** O teste inicial em `027875e` demonstrou que a personalização funcionava e a tabela desaparecia. A edição seletiva mantém os 52 blocos e as estruturas no mesmo download. Três modos, análise e revisão foram integrados ao fluxo local, preservando perfis e contratos legados. [ADR-0012](DECISIONS.md#adr-0012--editar-o-pacote-de-entrada-validado)
- **Revisão.** A inspeção visual motivou excluir células da formatação do corpo. A revisão independente levou a testes de estilos herdados, distâncias, estilos opcionais e PAGE fragmentado. As partes intactas foram comparadas por conteúdo ou SHA-256. [Matriz](preservacao.md)
- **Validação.** Passaram 124 testes Node e 22 Chromium, instalação, lint, cobertura, CSS e inicialização HTTP. A abertura no LibreOfficeDev confirmou a preservação nas duas amostras com as ressalvas do [experimento](experimento.md). A suíte completa registrou 44 falhas de inicialização por ausência de Firefox e WebKit, com instalação bloqueada por HTTP 403. [Resultados](testing.md#validação-da-130)
- **Pendências.** Validar no Word e nos dois navegadores indisponíveis. Conferir fontes e tabelas estreitas no editor de destino. A integração e o SHA remoto são registrados no PR. Nenhuma funcionalidade da 1.4 foi iniciada.

### SESSION-0008 — FORMARE 1.3.1

- A branch `fix/formare-v1.3.1` partiu de `72d3636` da `main`, com checkout limpo. O PR #8 estava integrado e o ruleset da `main` exigia `formatador-docx`. [PR #8](https://github.com/Sallmonella0/Formatador-texto/pull/8) · [Ruleset](https://github.com/Sallmonella0/Formatador-texto/rules/29701486)
- A reprodução da 1.3.0 usou downloads HTTP em ABNT nos três modos, sem folhas adicionais. O modo Completo promoveu 12 entradas do sumário e reduziu o título de uma capa de 36 para 12 pt. As duas regressões foram reproduzidas em fixture sintética antes da edição. [Validação](testing.md#validação-da-131)
- T-018 e T-019 acrescentaram proteção de campos e regiões iniciais, seleção explícita de seções e validação das escolhas por arquivo. O diagnóstico explica que uma página inicial pode compartilhar geometria com o corpo. [ADR-0013](DECISIONS.md#adr-0013--compartilhar-o-mapa-de-proteção-entre-revisão-e-edição) · [Matriz](preservacao.md)
- No ensaio HTTP da 1.3.1, os três modos e suas segundas passagens preservaram 17 títulos, as 16 entradas automáticas e a capa. O modo Completo aplicou o perfil a texto elegível. O Writer abriu as saídas e recalculou o sumário em cópias com o mesmo resultado do original atualizado. [Validação](testing.md#validação-da-131) · [Comparações sintéticas](preservacao.md#comparações-visuais-da-131)
- Passaram 137 testes Node.js e 24 cenários Chromium. A ausência de Firefox e WebKit e o bloqueio de instalação foram registrados. [Testes](testing.md#validação-da-131)
- O roteiro manual cobre atualização em cópias descartáveis no Word para Windows. A implementação desta sessão se limita à versão 1.3.1. O PR registra o SHA verificado, a CI e a integração. [Roteiro](testing.md#validação-manual-no-word-para-windows)

## Importação de sessões anteriores

1. Use relatórios disponibilizados pelo responsável e verifique commits, PRs, issues e execuções citados. Registre a origem e indique evidências ausentes ou resultados apenas relatados.
2. Compare data, escopo, commit e PR com este histórico. Acrescente referências ou retificações a atividades já registradas, evitando duplicar uma sessão.
3. Para atividade inédita, atribua o próximo `SESSION-NNNN` disponível e registre a data original quando conhecida. Inclua referência cronológica em caso de importação retroativa e preserve os identificadores anteriores.
4. Resuma apenas fatos técnicos publicáveis. Retire conversas privadas, dados pessoais, credenciais, conteúdo de documentos e material confidencial.
5. Quando o arquivo ficar extenso, arquive os registros antigos por ano e mantenha um índice com identificadores e links neste arquivo.
