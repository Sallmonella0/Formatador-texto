# FORMARE — Controle de tarefas

Prioridades **P0** crítica, **P1** alta, **P2** média e **P3** baixa. **Requisito** identifica trabalho solicitado ou regra já estabelecida. **Sugestão** identifica uma recomendação de auditoria que ainda depende de priorização. A versão indicativa de uma sugestão pode ser revista conforme o modelo de execução.

## Concluídas

| ID | Trabalho e origem | Prioridade | Versão | Dependências | Critério de conclusão e evidência |
| --- | --- | --- | --- | --- | --- |
| T-001 | Remover Gemini e validar o processamento local. Requisito. | P1 | 1.0 | Leitura e geração DOCX | Fluxo local sem SDK de IA, testado com conexões externas bloqueadas. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) |
| T-002 | Implantar CI e registrar o fluxo de integração. Requisito. | P1 | 1.0 | T-001, Node.js 24 | Workflow executado com sucesso e check obrigatório verificado. [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2) · [CI da base](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49815192393) |
| T-003 | Auditar a base funcional após o PR #1. Requisito. | P1 | 1.0 | T-001, T-002 | Auditoria de leitura, 27 testes aprovados e achados rastreáveis. [SESSION-0001](SESSION_LOG.md#session-0001--auditoria-técnica-da-main) |
| T-004 | Versionar a memória técnica do FORMARE. Requisito. | P1 | 1.0 | T-003 | Oito arquivos documentais validados e integrados na `main`. [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3) · [SESSION-0002](SESSION_LOG.md#session-0002--memória-técnica-persistente) |
| T-007 | Limitar a expansão do DOCX, a memória, a concorrência e o tempo de processamento. Requisito. | P1 | 1.0.1 | T-001, política de execução e arquivos aceitos | Limites, isolamento e recuperação comprovados com pacotes sintéticos, saturação, desconexões e expiração. [Evidências](SESSION_LOG.md#session-0004--estabilização-técnica) |
| T-008 | Rever escuta, CORS e privacidade dos documentos. Requisito. | P1 | 1.0.1 | Modelo de execução definido | Loopback confirmado com npm start. Origem, cache, conexões, logs e temporários verificados nos testes. [Evidências](SESSION_LOG.md#session-0004--estabilização-técnica) |
| T-005 | Adotar identidade FORMARE grafite e vermelha e documentar o uso. Requisito. | P1 | 1.1 | T-004, T-007, T-008 | Marca, guia e aviso de reconstrução verificados na interface. [README](../README.md) · [Marca](brand-guidelines.md) |
| T-006 | Corrigir upload, responsividade e acessibilidade. Requisito. | P1 | 1.1 | T-007, T-008 | Seleção, foco, arraste, trava de envio e largura mínima verificados no Chromium. [Testes](testing.md) |
| T-009 | Remover `.next` do rastreamento, validar CSS e testar o fluxo no navegador. Requisito. | P2 | 1.1 | T-005, T-006 para os cenários de navegador | Artefatos retirados, Node.js 24 declarado e workflow com CSS e Chromium. [Workflow](../.github/workflows/ci.yml) |
| T-010 | Tornar opções e perfis configuráveis. Requisito. | P1 | 1.2 | T-005, T-006 | Fluxo implementado com validação de configuração, opções por estilo, compatibilidade HTTP e perfis locais. Integrada pelo PR #7. [Perfis](perfis.md) · [API](api.md) |
| T-011 | Definir determinismo, capa e paginação. Requisito. | P1 | 1.2 | T-010 | Equivalência de OOXML e políticas de elementos iniciais, cabeçalho e numeração cobertas por testes. Integrada pelo PR #7. [KI-004](KNOWN_ISSUES.md#ki-004--capa-vazia-e-perfis-parciais) · [KI-005](KNOWN_ISSUES.md#ki-005--docx-varia-entre-execuções) |
| T-012 | Preservar estruturas DOCX. Requisito. | P1 | 1.3 | T-007, T-008, T-010 | Edição seletiva implementada e validada na [matriz](preservacao.md) com [comparação e inspeção no Writer](experimento.md). |
| T-018 | Proteger sumário e listas automáticas de figuras e tabelas. Requisito. | P1 | 1.3.1 | T-012 | Campos, resultados, formatação herdada e títulos seguintes verificados no download. [Matriz](preservacao.md) · [KI-011](KNOWN_ISSUES.md#ki-011--entradas-de-sumário-formatadas-como-títulos) |
| T-019 | Preservar páginas iniciais e escolher regiões e seções. Requisito. | P1 | 1.3.1 | T-010, T-012, T-018 | A edição mantém regiões detectadas, valida escolhas contra a entrada e exige decisão para gerar folha adicional. [Revisão](preservacao.md#revisar-regiões-e-seções) · [KI-012](KNOWN_ISSUES.md#ki-012--formatação-direta-de-capas-e-geometria-compartilhada) |

## Em andamento

A validação em Microsoft Word permanece pendente de ambiente compatível. [Roteiro para Windows](testing.md#validação-manual-no-word-para-windows) · [KI-003](KNOWN_ISSUES.md#ki-003--perda-de-estrutura-do-docx)

## Pendentes

| ID | Trabalho e origem | Prioridade | Versão | Dependências | Critério de conclusão e referências |
| --- | --- | --- | --- | --- | --- |
| T-013 | Implementar regras acadêmicas avançadas. Requisito. | P2 | 1.4 | T-010, T-012, normas e manuais confirmados | Perfis com referências, testes por regra e relatório de inconsistências. [Roadmap](../ROADMAP.md#14--normas-acadêmicas) |
| T-014 | Validar prévia, comparação e PDF locais. Requisito. | P2 | 1.5 | T-012, T-013 | Provar consistência entre prévia e PDF usando configuração compartilhada e renderizador comum para paginação fiel. Validar fontes, geometria de página e limites por trabalho. [KI-010](KNOWN_ISSUES.md#ki-010--substituição-de-fontes-na-conversão) |
| T-015 | Avaliar publicação online. Requisito de avaliação. | P3 | 2.0 | T-014, modelo de execução e requisitos de privacidade | Registrar uma decisão de viabilidade e condições de infraestrutura. [Roadmap](../ROADMAP.md#20--planejamento-futuro) |
| T-016 | Alinhar a documentação sobre Auto-merge à política aplicável. Sugestão. | P2 | 1.0, proposta | Orientação explícita do mantenedor | Registrar quando a integração direta pelo PR é autorizada e quando deve aguardar intervenção humana. Preservar o check obrigatório e a proteção da `main`. [KI-009](KNOWN_ISSUES.md#ki-009--divergência-no-fluxo-de-auto-merge) |
| T-017 | Importar registros de sessões anteriores disponibilizados pelo responsável. Sugestão. | P3 | 1.0, proposta | Relatórios autorizados e verificáveis | Conferir duplicidade por data, commits e PRs, resumir fatos técnicos e registrar a fonte sem copiar conteúdo privado. [Importação](SESSION_LOG.md#importação-de-sessões-anteriores) |

## Bloqueadas

A consulta inicial não encontrou tarefas de produto iniciadas que estivessem bloqueadas. As dependências e informações ainda necessárias para itens planejados aparecem nas tabelas acima.
