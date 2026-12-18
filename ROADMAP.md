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

- **Estado.** Integrado em `aa23486`. [PR #5](https://github.com/Sallmonella0/Formatador-texto/pull/5)
- **Objetivo.** Tornar previsível o consumo de recursos ao formatar DOCX e tornar explícita a política de privacidade dos documentos.
- **Funcionalidades previstas.** Limites para o tamanho total descompactado e o número de entradas do DOCX. Controle de concorrência, memória e tempo por trabalho. Revisão de CORS, endereço de escuta e cache do download de acordo com o modo de execução.
- **Dependências.** Fluxo DOCX e CI da 1.0. Definir a execução individual em loopback e os requisitos de acesso e TLS caso haja execução compartilhada.
- **Critérios de conclusão.** Validar limites de entrada e de expansão antes do processamento completo, mantendo o fluxo atual para documentos dentro dos limites. Testar, com dados fictícios, limites, concorrência, interrupções, prazos e falhas de geração, incluindo a liberação dos recursos após uma falha. Verificar onde o documento é processado, ausência de envio externo, de gravação persistente ou conteúdo em logs e política de cache da resposta.
- **Pendências.** Manter o uso individual. Reavaliar os limites ao mudar as cargas ou o modelo de execução. [Medições](docs/DECISIONS.md#medições-e-escolha-dos-limites)

## 1.1 — Identidade visual e experiência do usuário

- **Estado.** Integrado em `ba1c7a2`. [PR #6](https://github.com/Sallmonella0/Formatador-texto/pull/6) · [Registro da sessão](docs/SESSION_LOG.md#session-0005--formare-110)
- **Objetivo.** Apresentar o produto como FORMARE e tornar o fluxo de seleção e exportação mais claro e acessível.
- **Entregas.** Identidade grafite e vermelha, interface responsiva, teclado, arraste, estados acessíveis, preferências locais e avisos sobre perda de estrutura. Node.js 24 declarado, `.next` removido do versionamento, CSS verificado na CI e roteiro de navegador automatizado.
- **Validação.** Seleção, troca, remoção, configuração de capa, erros e downloads das três predefinições passam pela interface. A suíte HTTP cobre a compatibilidade da rota e os controles da 1.0.1. [Testes](docs/testing.md) · [Guia e capturas](README.md)
- **Limitações.** As predefinições aplicam regras parciais, e a reconstrução pode perder elementos ricos. [Limitações](docs/limitations.md)

## 1.2 — Personalização

- **Estado.** Integrado em `4639bd3` pelo [PR #7](https://github.com/Sallmonella0/Formatador-texto/pull/7). A situação da CI e da integração consta no PR. [Registro da sessão](docs/SESSION_LOG.md#session-0006--formare-120)
- **Objetivo.** Personalizar documentos e guardar perfis reutilizáveis, com compatibilidade para clientes legados.
- **Entregas.** Seis predefinições, estilos de texto independentes, dimensões e elementos de página, capa e folha de rosto opcionais, perfis locais e JSON com versão. [Perfis](docs/perfis.md)
- **Critérios de conclusão.** Verificar efeitos no OOXML, os limites e as chamadas antigas, o fluxo do navegador, a equivalência semântica das exportações e o check obrigatório `formatador-docx`. [Testes](docs/testing.md) · [API](docs/api.md) · [Equivalência](docs/DECISIONS.md#adr-0011--comparar-o-conteúdo-do-pacote-docx-entre-exportações)
- **Limitações.** ABNT e APA são predefinições parciais. A reconstrução conserva a ordem textual dos casos cobertos e mantém as perdas estruturais registradas. [Problemas conhecidos](docs/KNOWN_ISSUES.md#ki-003--perda-de-estrutura-do-docx)

## 1.3 — Preservação documental

- **Estado.** A 1.3.0 introduziu a edição seletiva. A 1.3.1 protege os campos automáticos e as páginas iniciais e permite escolher regiões e seções para preservação. [Matriz](docs/preservacao.md)
- **Objetivo.** Conservar a estrutura do DOCX ao aplicar formatação.
- **Funcionalidades previstas.** Imagens, tabelas, estilos, listas, cabeçalhos, rodapés e elementos avançados do DOCX.
- **Dependências.** Limites da 1.0.1, configuração da 1.2 e amostras fictícias de Word e LibreOffice.
- **Critérios de conclusão.** Validar a preservação dos elementos no escopo, a ordem do texto e os relacionamentos relevantes. Comunicar perdas dos elementos ainda sem suporte e verificar que o processamento não resolve referências externas.
- **Pendências.** Validar criação e reabertura no Microsoft Word quando disponível. A [comparação dos três métodos](docs/experimento.md) fundamenta a escolha da edição seletiva. [Perda estrutural observada](docs/KNOWN_ISSUES.md#ki-003--perda-de-estrutura-do-docx)

### 1.3.1 — Sumários e páginas iniciais

T-018 cobre a proteção de campos e de formatação herdada. T-019 cobre a preservação de páginas iniciais, a escolha de seções e o controle da geração de folhas adicionais. Os dois itens mantêm o formato de perfis da 1.2 e os três modos da 1.3. [Tarefas](docs/TODO.md) · [Validação](docs/testing.md#validação-da-131)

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
