# FORMARE — Roadmap

O planejamento segue as versões abaixo. Os critérios de conclusão orientam tarefas futuras e devem ser validados antes de qualquer lançamento. As prioridades e a origem de cada tarefa constam no [controle de trabalho](docs/TODO.md).

## 1.0 — Base funcional

- **Estado.** Concluído no escopo de implementação. A base funcional `1.0.0` está na `main`. A integração da memória técnica é rastreada no [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3).
- **Objetivo.** Oferecer formatação local verificável e uma base sustentável para evolução.
- **Funcionalidades previstas.** Processamento DOCX local, remoção da IA, testes automatizados, integração contínua e estrutura inicial de documentação.
- **Dependências.** Node.js 24, bibliotecas de leitura e escrita DOCX e check `formatador-docx`.
- **Critérios de conclusão.** Instalação limpa, lint, testes e check obrigatório aprovados, fluxo local verificado e documentação inicial integrada.
- **Pendências.** Acompanhar a revisão e integração da documentação no PR #3. Uma eventual publicação da versão depende de tarefa própria.

## 1.1 — Identidade visual e experiência do usuário

- **Estado.** Planejado.
- **Objetivo.** Apresentar o produto como FORMARE e tornar o fluxo de upload e download mais claro e acessível.
- **Funcionalidades previstas.** Marca FORMARE, identidade grafite e vermelho, modernização da interface, responsividade, acessibilidade e documentação de utilização.
- **Dependências.** Base 1.0 e preservação do contrato de `POST /formatar` e dos perfis atuais.
- **Critérios de conclusão.** Upload operável por teclado e ponteiro, sem rolagem horizontal com nomes longos em telas estreitas. Validar download dos três perfis, mensagens de erro e documentação do que o DOCX exportado preserva.
- **Pendências.** Detalhar a identidade visual e os critérios de acessibilidade. Avaliar controles de disponibilidade e configuração de execução local descritos no [backlog](docs/TODO.md).

## 1.2 — Personalização

- **Estado.** Planejado.
- **Objetivo.** Permitir personalização sem alterar o comportamento dos perfis existentes por padrão.
- **Funcionalidades previstas.** Fontes, margens, espaçamentos, recuos, alinhamentos e perfis de configuração.
- **Dependências.** Fluxo de opções da 1.1 e asserções de referência para os perfis da 1.0.
- **Critérios de conclusão.** Validar unidades, limites, valores padrão e opções antigas. Confirmar no OOXML as propriedades aplicadas e documentar o contrato de determinismo da saída.
- **Pendências.** Definir esquema e política para capa, numeração e reprodutibilidade do arquivo.

## 1.3 — Preservação documental

- **Estado.** Planejado.
- **Objetivo.** Conservar a estrutura do DOCX ao aplicar formatação.
- **Funcionalidades previstas.** Imagens, tabelas, estilos, listas, cabeçalhos, rodapés e elementos avançados do DOCX.
- **Dependências.** Configuração da 1.2, limites de processamento e conjunto de amostras fictícias provenientes de editores independentes.
- **Critérios de conclusão.** Validar a preservação dos elementos no escopo, a ordem do texto e os relacionamentos relevantes. Comunicar perdas dos elementos ainda sem suporte.
- **Pendências.** Comparar alteração seletiva de OOXML e reconstrução por um modelo estrutural. Definir política para metadados e referências externas.

## 1.4 — Normas acadêmicas

- **Estado.** Planejado.
- **Objetivo.** Aplicar regras acadêmicas explícitas, rastreáveis às respectivas referências.
- **Funcionalidades previstas.** Regras avançadas, validação de conformidade e relatórios de inconsistências.
- **Dependências.** Perfis da 1.2 e estrutura documental preservada na 1.3.
- **Critérios de conclusão.** Relacionar cada regra à edição da norma ou ao manual institucional. Testar aplicação de estilos, títulos, citações, elementos pré-textuais e paginação, além dos diagnósticos de inconsistência.
- **Pendências.** Confirmar normas, edições e manuais prioritários.

## 1.5 — Pré-visualização e PDF

- **Estado.** Planejado.
- **Objetivo.** Permitir revisar o resultado, compará-lo com o original e exportar em PDF localmente.
- **Funcionalidades previstas.** Pré-visualização documental, comparação entre original e formatado e exportação PDF.
- **Dependências.** Preservação da 1.3, regras e paginação da 1.4 e estratégia local para renderização e fontes.
- **Critérios de conclusão.** Validar consistência entre prévia e PDF, paginação, fontes, fidelidade em amostras e ausência de envio para serviços externos.
- **Pendências.** Avaliar conversor local, por exemplo LibreOffice headless, avaliar licenças e substituição de fontes e definir isolamento e limites por conversão.

## 2.0 — Planejamento futuro

- **Estado.** Em avaliação.
- **Objetivo.** Determinar se há um modelo viável de publicação online.
- **Funcionalidades previstas.** Avaliação de infraestrutura e disponibilização pública.
- **Dependências.** Resultados da 1.5 e definição do modelo de execução e privacidade. O uso de APIs externas para processar documentos segue vedado.
- **Critérios de conclusão.** Registrar decisão de viabilidade, modelo de execução, requisitos de acesso, privacidade e capacidade antes de comprometer uma publicação.
- **Pendências.** Validar público, necessidade de hospedagem e requisitos operacionais. A publicação ainda não foi aprovada.
