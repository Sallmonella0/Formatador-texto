# FORMARE — Controle de tarefas

Prioridades **P0** crítica, **P1** alta, **P2** média e **P3** baixa. **Requisito** identifica trabalho solicitado ou regra já estabelecida. **Sugestão** identifica uma recomendação de auditoria que ainda depende de priorização. A versão indicativa de uma sugestão pode ser revista conforme o modelo de execução.

## Concluídas

| ID | Trabalho e origem | Prioridade | Versão | Dependências | Critério de conclusão e evidência |
| --- | --- | --- | --- | --- | --- |
| T-001 | Remover Gemini e validar o processamento local. Requisito. | P1 | 1.0 | Leitura e geração DOCX | Fluxo local sem SDK de IA, testado com conexões externas bloqueadas. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) |
| T-002 | Implantar CI e registrar o fluxo de integração. Requisito. | P1 | 1.0 | T-001, Node.js 24 | Workflow executado com sucesso e check obrigatório verificado. [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2) · [CI da base](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49815192393) |
| T-003 | Auditar a base funcional após o PR #1. Requisito. | P1 | 1.0 | T-001, T-002 | Auditoria de leitura, 27 testes aprovados e achados rastreáveis. [SESSION-0001](SESSION_LOG.md#session-0001--auditoria-técnica-da-main) |
| T-004 | Versionar a memória técnica do FORMARE. Requisito. | P1 | 1.0 | T-003 | Oito arquivos documentais validados e publicados no [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3). O PR registra o estado da integração. [SESSION-0002](SESSION_LOG.md#session-0002--memória-técnica-persistente) |

## Em andamento

Nenhuma tarefa de produto em implementação na data de referência. Acompanhe a entrega documental no [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3).

## Pendentes

| ID | Trabalho e origem | Prioridade | Versão | Dependências | Critério de conclusão e referências |
| --- | --- | --- | --- | --- | --- |
| T-005 | Adotar identidade FORMARE grafite e vermelha e documentar o uso. Requisito. | P1 | 1.1 | T-004 | O fluxo mantém os três perfis e explica instalação, privacidade e perdas da reconstrução textual. [Roadmap](../ROADMAP.md#11--identidade-visual-e-experiência-do-usuário) |
| T-006 | Corrigir upload, responsividade e acessibilidade. Requisito da experiência. | P1 | 1.1 | T-004 | Seleção por teclado e arrastar e soltar, rótulos associados, erros anunciados e nomes longos sem rolagem horizontal. [KI-001](KNOWN_ISSUES.md#ki-001--acessibilidade-e-interação-no-upload) · [KI-002](KNOWN_ISSUES.md#ki-002--rolagem-horizontal-com-nomes-longos) |
| T-007 | Limitar expansão de DOCX e concorrência. Sugestão. | P1 | 1.1, proposta | Política de execução e arquivos aceitos | Definir orçamento de entradas, bytes descompactados e tempo por trabalho. Verificar rejeição e recuperação com fixtures controladas. [KI-006](KNOWN_ISSUES.md#ki-006--limites-de-recursos-do-processamento) |
| T-008 | Rever escuta, CORS e cache do download. Sugestão. | P1 em ambiente compartilhado, P2 em loopback | 1.1, proposta | Modelo de execução definido | Validar loopback para uso individual e política explícita de acesso para outros modos. Documentar a localização do processamento e o tratamento das respostas com documentos. [KI-007](KNOWN_ISSUES.md#ki-007--exposição-da-porta-e-política-http) |
| T-009 | Remover artefatos legados e ampliar a CI. Sugestão. | P2 | 1.1, proposta | T-005, T-006 para os cenários de browser | Limpar rastreamento de `.next`, declarar Node.js 24 no projeto e avaliar verificação de CSS e teste de upload no navegador. [KI-008](KNOWN_ISSUES.md#ki-008--artefatos-legados-e-lacunas-de-validação) |
| T-010 | Tornar opções e perfis configuráveis. Requisito. | P1 | 1.2 | T-005, T-006 | Separar validação HTTP, configuração e geração. Validar unidades e manter opções antigas e resultados padrão. [Roadmap](../ROADMAP.md#12--personalização) · [Gerador atual](../formatDocx.js) |
| T-011 | Definir determinismo do arquivo e políticas de capa e paginação. Sugestão. | P1 | 1.2, proposta | T-010 | Confirmar o critério de equivalência entre saídas, proteger os perfis existentes com testes e estabelecer comportamento explícito para capa vazia. [KI-004](KNOWN_ISSUES.md#ki-004--capa-vazia-e-perfis-parciais) · [KI-005](KNOWN_ISSUES.md#ki-005--docx-varia-entre-execuções) |
| T-012 | Preservar estruturas DOCX. Requisito. | P1 | 1.3 | T-007, T-010 | Comparar alteração seletiva do OOXML com modelo estrutural e validar imagens, tabelas, estilos, listas, cabeçalhos e rodapés com fixtures independentes. [KI-003](KNOWN_ISSUES.md#ki-003--perda-de-estrutura-do-docx) |
| T-013 | Implementar regras acadêmicas avançadas. Requisito. | P2 | 1.4 | T-010, T-012, normas e manuais confirmados | Perfis com referências, testes por regra e relatório de inconsistências. [Roadmap](../ROADMAP.md#14--normas-acadêmicas) |
| T-014 | Validar prévia, comparação e PDF locais. Requisito. | P2 | 1.5 | T-012, T-013 | Provar consistência de renderização, fontes e paginação entre prévia e PDF. [KI-010](KNOWN_ISSUES.md#ki-010--substituição-de-fontes-na-conversão) |
| T-015 | Avaliar publicação online. Requisito de avaliação. | P3 | 2.0 | T-014, modelo de execução e requisitos de privacidade | Registrar uma decisão de viabilidade e condições de infraestrutura. [Roadmap](../ROADMAP.md#20--planejamento-futuro) |
| T-016 | Alinhar a documentação sobre Auto-merge à política aplicável. Sugestão. | P2 | 1.0, proposta | Orientação explícita do mantenedor | Registrar quando a integração direta pelo PR é autorizada e quando deve aguardar intervenção humana. Preservar o check obrigatório e a proteção da `main`. [KI-009](KNOWN_ISSUES.md#ki-009--divergência-no-fluxo-de-auto-merge) |
| T-017 | Importar registros de sessões anteriores disponibilizados pelo responsável. Sugestão. | P3 | 1.0, proposta | Relatórios autorizados e verificáveis | Conferir duplicidade por data, commits e PRs, resumir fatos técnicos e registrar a fonte sem copiar conteúdo privado. [Importação](SESSION_LOG.md#importação-de-sessões-anteriores) |

## Bloqueadas

A consulta inicial não encontrou tarefas de produto iniciadas que estivessem bloqueadas. As dependências e informações ainda necessárias para itens planejados aparecem nas tabelas acima.
