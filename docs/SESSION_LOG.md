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
- Pull Request: [revisão desta branch](https://github.com/Sallmonella0/Formatador-texto/pulls?q=is%3Apr+head%3Adocs%2Fpersistent-project-context)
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

Confirmar a situação da integração pelo PR. Fatos de sessões anteriores permanecem pendentes de relatórios fornecidos e deduplicados. A identidade visual e os demais trabalhos da v1.1 aguardam autorização.

#### Próximos passos

Abrir uma nova tarefa da v1.1 quando autorizada. Começar pelo fluxo de upload acessível e pela documentação de uso sem alterar o contrato do DOCX.

#### Referências

[Contexto](CONTEXT.md) · [Tarefas](TODO.md) · [Registro do fluxo](../AGENTS.md) · [Ruleset da main](https://github.com/Sallmonella0/Formatador-texto/rules/29701486)

## Importação de sessões anteriores

1. Use relatórios disponibilizados pelo responsável e verifique commits, PRs, issues e execuções citados. Registre a origem e indique evidências ausentes ou resultados apenas relatados.
2. Compare data, escopo, commit e PR com este histórico. Acrescente referências ou retificações a atividades já registradas, evitando duplicar uma sessão.
3. Para atividade inédita, atribua o próximo `SESSION-NNNN` disponível e registre a data original quando conhecida. Inclua referência cronológica em caso de importação retroativa e preserve os identificadores anteriores.
4. Resuma apenas fatos técnicos publicáveis. Retire conversas privadas, dados pessoais, credenciais, conteúdo de documentos e material confidencial.
5. Quando o arquivo ficar extenso, arquive os registros antigos por ano e mantenha um índice com identificadores e links neste arquivo.
