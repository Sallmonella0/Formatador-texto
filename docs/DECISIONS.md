# FORMARE — Decisões técnicas

Os registros descrevem decisões verificáveis. A data corresponde à evidência indicada. Registre propostas como **Proposta** até autorização. Use **Aceita**, **Rejeitada**, **Substituída** ou **Obsoleta** quando o estado mudar e referencie a decisão sucessora quando houver.

## ADR-0001 — Retirar Gemini e manter o produto sem IA

- **Data.** 2026-12-16, integração do PR #1.
- **Estado.** Aceita.
- **Contexto.** Uma revisão anterior integrava Gemini para classificar o conteúdo de documentos.
- **Problema.** A análise dependia de um modelo e de uma credencial externa, incompatíveis com a execução local requerida.
- **Alternativas consideradas.** Desconhecidas no histórico consultado. A integração anterior é verificável pelo diff do PR.
- **Decisão.** Remover o SDK, a configuração e as chamadas do produto e manter a restrição permanente de ausência de IA.
- **Justificativa confirmada.** O PR declara como objetivo validar o processamento local, preservando a remoção do Gemini.
- **Consequências positivas.** A classificação opera sem serviço de IA, conta ou credencial para processar documentos.
- **Limitações.** A classificação depende dos estilos reconhecidos e das regras implementadas. O PR registra a revogação da credencial antiga. A confirmação no provedor está fora da evidência consultada.
- **Referências.** [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) · [Manifesto](../package.json) · [ADR-0002](#adr-0002--processar-documentos-localmente-com-regras-determinísticas)

## ADR-0002 — Processar documentos localmente com regras determinísticas

- **Data.** 2026-12-16, integração do PR #1.
- **Estado.** Aceita.
- **Contexto.** O produto recebe e devolve DOCX pela mesma origem e precisa preservar o conteúdo textual.
- **Problema.** Classificar e formatar parágrafos em um fluxo repetível sem enviar conteúdo a processadores externos.
- **Alternativas consideradas.** O analisador documenta que `extractRawText` perde estilos e não distingue quebras de linha de parágrafos. Outras alternativas históricas são desconhecidas.
- **Decisão.** Ler o DOCX em memória, classificar a partir dos estilos reconhecidos e de regras textuais fixas, e gerar a saída com `docx`. APIs externas para documentos ficam fora do fluxo.
- **Justificativa confirmada.** Usar os estilos do Word preserva informação de classificação. Regras locais cobrem os parágrafos restantes.
- **Consequências positivas.** O fluxo pode ser testado com rede externa bloqueada. O texto original e seus caracteres são preservados nos casos cobertos.
- **Limitações.** A estrutura rica é reduzida, e metadados do empacotamento variam entre exportações. Um servidor hospedado recebe o documento no host que executa o produto.
- **Referências.** [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) · [Analisador](../analisarDocx.js) · [Testes de integração](../tests/integration/formatacao.test.js)

## ADR-0003 — Validar a aplicação com GitHub Actions

- **Data.** 2026-12-16, integração do PR #1.
- **Estado.** Aceita.
- **Contexto.** A alteração que consolidou o processamento local também acrescentou testes do DOCX e da rota HTTP.
- **Problema.** Verificar instalação, lint, processamento e inicialização em um ambiente repetível antes de integrar mudanças.
- **Alternativas consideradas.** Desconhecidas no histórico consultado.
- **Decisão.** Executar o workflow `CI Formatador` em pushes à `main`, PRs destinados à `main` e acionamentos manuais. O job `formatador-docx` usa Ubuntu, Node.js 24, `npm ci`, lint, testes e um teste de inicialização HTTP.
- **Justificativa confirmada.** O PR especifica reproduzir a validação do processamento local na CI.
- **Consequências positivas.** Há um check verificável sobre o caminho normal de execução e testes com conteúdo fictício.
- **Limitações.** A CI atual não cobre interação em navegador, medição de cobertura, build de CSS ou renderização em editor de texto.
- **Referências.** [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) · [Workflow](../.github/workflows/ci.yml) · [Ruleset](https://github.com/Sallmonella0/Formatador-texto/rules/29701486)

## ADR-0004 — Integrar mudanças por branches e PRs

- **Data.** 2026-12-16, integração do PR #2.
- **Estado.** Aceita.
- **Contexto.** O PR #2 registrou o fluxo vigente no `AGENTS.md`. O ruleset ativo exige PR, histórico linear e o check `formatador-docx` atualizado.
- **Problema.** Preservar alterações locais e associar a integração à revisão e ao commit verificado.
- **Alternativas consideradas.** O `AGENTS.md` descreve squash direto pelo PR e Auto-merge quando cabível. Justificativas históricas para outras estratégias são desconhecidas.
- **Decisão.** Trabalhar em branches separadas, usar Conventional Commits, validar Node.js 24 e integrar por PR para `main`, conforme o fluxo vigente e as restrições explícitas da tarefa. Push direto, force push e bypass das proteções ficam vedados.
- **Justificativa confirmada.** O `AGENTS.md` exige verificar o mesmo commit destinado à integração e preservar as proteções da `main`.
- **Consequências positivas.** O histórico central identifica os PRs e a CI permite rastrear o resultado por commit.
- **Limitações.** A possibilidade de habilitar Auto-merge no repositório não substitui a autorização da tarefa. A divergência entre o fluxo padrão e a restrição de Auto-merge desta sessão foi registrada como [KI-009](KNOWN_ISSUES.md#ki-009--divergência-no-fluxo-de-auto-merge).
- **Referências.** [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2) · [AGENTS.md](../AGENTS.md) · [Ruleset](https://github.com/Sallmonella0/Formatador-texto/rules/29701486)

## ADR-0005 — Adotar a identidade FORMARE na v1.1

- **Data.** 2026-12-16, solicitação de memória técnica.
- **Estado.** Aceita como planejamento.
- **Contexto.** A aplicação e o repositório de origem são conhecidos como Formatador-texto. A solicitação definiu o nome FORMARE e a identidade grafite e vermelho.
- **Problema.** Registrar a direção da marca antes de iniciar as alterações de interface e documentação de uso.
- **Alternativas consideradas.** Desconhecidas.
- **Decisão.** Usar FORMARE como nome planejado nos documentos e reservar a aplicação visual para a v1.1.
- **Justificativa confirmada.** O usuário definiu a identidade e delimitou esta etapa à documentação de continuidade.
- **Consequências positivas.** Novas sessões distinguem a marca futura da apresentação atual da aplicação.
- **Limitações.** A interface, o nome do pacote e a URL do repositório ainda usam a base existente. Renomeação técnica do repositório ou do pacote não foi decidida.
- **Referências.** [Roadmap da v1.1](../ROADMAP.md#11--identidade-visual-e-experiência-do-usuário) · [Registro da solicitação](SESSION_LOG.md#session-0002--memória-técnica-persistente)

## ADR-0006 — Versionar o contexto de continuidade no repositório

- **Data.** 2026-12-16, solicitação de memória técnica.
- **Estado.** Aceita.
- **Contexto.** Codex e ChatGPT no projeto FREELA podem usar o mesmo repositório, conforme o acesso concedido a cada sessão.
- **Problema.** Recuperar estado, decisões, achados e planejamento sem depender do acesso a conversas anteriores.
- **Alternativas consideradas.** Desconhecidas.
- **Decisão.** Versionar a documentação de continuidade, referenciar evidências e atualizar os registros pertinentes no mesmo PR da tarefa. Para trabalho somente leitura, registrar a continuidade na resposta.
- **Justificativa confirmada.** A solicitação pede que sessões autorizadas possam retomar o projeto a partir do GitHub.
- **Consequências positivas.** A memória técnica acompanha o código e pode ser lida pelas duas ferramentas quando autorizadas.
- **Limitações.** O registro depende de atualização nas tarefas futuras e de relatórios fornecidos para preencher lacunas. Informações privadas e credenciais ficam fora do repositório.
- **Referências.** [AGENTS.md](../AGENTS.md) · [Contexto](CONTEXT.md) · [Histórico e importação](SESSION_LOG.md)
