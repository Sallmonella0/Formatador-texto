# FORMARE — Roadmap

O planejamento segue as versões abaixo. Os critérios de conclusão orientam tarefas futuras e devem ser validados antes de qualquer lançamento. As prioridades e a origem de cada tarefa constam no [controle de trabalho](docs/TODO.md).

## 1.0 — Base funcional

- **Estado.** Concluído no escopo de implementação. A base funcional `1.0.0` e a memória técnica estão na `main`. [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3)
- **Objetivo.** Oferecer formatação local verificável e uma base sustentável para evolução.
- **Funcionalidades previstas.** Processamento DOCX local, remoção da IA, testes automatizados, integração contínua e estrutura inicial de documentação.
- **Dependências.** Node.js 24, bibliotecas de leitura e escrita DOCX e check `formatador-docx`.
- **Critérios de conclusão.** Instalação limpa, lint, testes e check obrigatório aprovados, fluxo local verificado e documentação inicial integrada.
- **Pendências.** Uma eventual publicação formal da versão depende de tarefa própria.

## 1.0.1 — Estabilização técnica

- **Estado.** Planejado, antes da v1.1.
- **Objetivo.** Tornar previsível o consumo de recursos ao formatar DOCX e tornar explícita a política de privacidade dos documentos.
- **Funcionalidades previstas.** Limites para o tamanho total descompactado e o número de entradas do DOCX. Controle de concorrência, memória e tempo por trabalho. Revisão de CORS, endereço de escuta e cache do download de acordo com o modo de execução.
- **Dependências.** Fluxo DOCX e CI da 1.0. Definir a execução individual em loopback e os requisitos de acesso e TLS caso haja execução compartilhada.
- **Critérios de conclusão.** Validar limites de entrada e de expansão antes do processamento completo, mantendo o fluxo atual para documentos dentro dos limites. Testar, com dados fictícios, limites, concorrência, interrupções, prazos e falhas de geração, incluindo a liberação dos recursos após uma falha. Verificar onde o documento é processado, ausência de envio externo, de gravação persistente ou conteúdo em logs e política de cache da resposta.
- **Pendências.** Medir o custo em amostras representativas e definir os orçamentos. Avaliar isolamento do processamento pesado, loopback por padrão, retirada do CORS amplo para a mesma origem e `Cache-Control: no-store` no download. [Tarefas](docs/TODO.md) · [Achados de recursos e privacidade](docs/KNOWN_ISSUES.md#ki-006--limites-de-recursos-do-processamento)

## 1.1 — Identidade visual e experiência do usuário

- **Estado.** Planejado.
- **Objetivo.** Apresentar o produto como FORMARE e tornar o fluxo de upload e download mais claro e acessível.
- **Funcionalidades previstas.** Marca FORMARE, identidade grafite e vermelho, interface responsiva, upload acessível, avisos de perda de conteúdo no fluxo e documentação de utilização. Remoção dos artefatos versionados de `.next`, testes de navegador e checagem de paridade do CSS versionado com o build na CI.
- **Dependências.** Estabilização da 1.0.1, com preservação do contrato de `POST /formatar` e dos perfis atuais.
- **Critérios de conclusão.** Validar no navegador a seleção por teclado e por arrastar e soltar, rótulos associados, progresso e erros anunciados e o botão de envio durante o processamento. Verificar nomes longos em telas estreitas, download dos três perfis, avisos sobre o que a saída perde e paridade do CSS gerado.
- **Pendências.** Detalhar a identidade visual e os cenários de acessibilidade. Declarar e documentar Node.js 24, incluindo instalação, uso e limites do produto. [Backlog](docs/TODO.md) · [Achados da interface](docs/KNOWN_ISSUES.md#ki-001--acessibilidade-e-interação-no-upload)

## 1.2 — Personalização

- **Estado.** Planejado.
- **Objetivo.** Permitir personalização sem alterar o comportamento dos perfis existentes por padrão.
- **Funcionalidades previstas.** Fontes, margens, espaçamentos, recuos, alinhamentos e perfis de configuração.
- **Dependências.** Fluxo de opções da 1.1 e asserções de referência para os perfis da 1.0.
- **Critérios de conclusão.** Validar unidades, limites, valores padrão e as opções existentes (`style`, `title`, `author`, `institution`). Confirmar no OOXML as propriedades aplicadas e manter testes de regressão dos três perfis. Definir se o determinismo exige equivalência das partes relevantes do OOXML ou igualdade binária do DOCX.
- **Pendências.** Separar validação HTTP, resolução de perfis e geração. Tornar explícitas as políticas de parágrafo, capa, cabeçalho e numeração, hoje parcialmente dependentes da identidade do objeto de estilo. Se a igualdade binária for exigida, controlar metadados, datas e ordem das entradas ZIP. [Perfis atuais e limitações](docs/KNOWN_ISSUES.md#ki-004--capa-vazia-e-perfis-parciais)

## 1.3 — Preservação documental

- **Estado.** Planejado.
- **Objetivo.** Conservar a estrutura do DOCX ao aplicar formatação.
- **Funcionalidades previstas.** Imagens, tabelas, estilos, listas, cabeçalhos, rodapés e elementos avançados do DOCX.
- **Dependências.** Limites da 1.0.1, configuração da 1.2 e amostras fictícias de Word e LibreOffice.
- **Critérios de conclusão.** Validar a preservação dos elementos no escopo, a ordem do texto e os relacionamentos relevantes. Comunicar perdas dos elementos ainda sem suporte e verificar que o processamento não resolve referências externas.
- **Pendências.** Comparar alteração seletiva de OOXML e reconstrução por um modelo que represente parágrafos, trechos formatados, mídias, tabelas, listas, estilos, seções e relacionamentos. Medir fidelidade e custo com as mesmas amostras e definir a preservação de metadados e referências. [Perda estrutural observada](docs/KNOWN_ISSUES.md#ki-003--perda-de-estrutura-do-docx)

## 1.4 — Normas acadêmicas

- **Estado.** Planejado.
- **Objetivo.** Aplicar regras acadêmicas explícitas, rastreáveis às respectivas referências.
- **Funcionalidades previstas.** Regras avançadas, validação de conformidade e relatórios de inconsistências.
- **Dependências.** Perfis da 1.2 e estrutura documental preservada na 1.3.
- **Critérios de conclusão.** Versionar perfis e relacionar cada regra à edição da norma ou ao manual institucional. Testar títulos e hierarquia, citações, elementos pré-textuais, sumário, paginação e diagnósticos de inconsistência.
- **Pendências.** Confirmar normas, edições e manuais prioritários.

## 1.5 — Pré-visualização e PDF

- **Estado.** Planejado.
- **Objetivo.** Permitir revisar o resultado, compará-lo com o original e exportar em PDF localmente.
- **Funcionalidades previstas.** Pré-visualização documental, comparação entre original e formatado e exportação PDF.
- **Dependências.** Preservação da 1.3, regras e paginação da 1.4 e estratégia local para renderização e fontes.
- **Critérios de conclusão.** Usar a mesma configuração para prévia e exportação e, para uma prévia paginada fiel, o mesmo renderizador. Validar tamanho de página, fontes, paginação e fidelidade em amostras, com processamento local.
- **Pendências.** Avaliar LibreOffice headless como conversor local com versão e fontes controladas. Verificar licenças e substituições de fontes e definir isolamento, prazo e limpeza por conversão. [Substituição observada](docs/KNOWN_ISSUES.md#ki-010--substituição-de-fontes-na-conversão)

## 2.0 — Planejamento futuro

- **Estado.** Em avaliação.
- **Objetivo.** Determinar se há um modelo viável de publicação online.
- **Funcionalidades previstas.** Avaliação de infraestrutura e disponibilização pública.
- **Dependências.** Resultados da 1.5 e definição do modelo de execução e privacidade. O uso de APIs externas para processar documentos segue vedado.
- **Critérios de conclusão.** Registrar decisão de viabilidade, modelo de execução, requisitos de acesso, privacidade e capacidade antes de comprometer uma publicação.
- **Pendências.** Validar público, necessidade de hospedagem e requisitos operacionais. A publicação ainda não foi aprovada.
