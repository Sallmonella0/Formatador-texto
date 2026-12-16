# FORMARE — Problemas conhecidos

Achados referenciados à `main` em [`1875ba3`](https://github.com/Sallmonella0/Formatador-texto/commit/1875ba3fb55a34a8294113dfbb9c521822ccdc6f), com aplicação na base `1.0.0` onde indicado. **Defeito confirmado** tem evidência de comportamento incorreto. **Limitação conhecida** descreve a fronteira atual do produto. **Risco a investigar** parte de um fato verificável e tem impacto ainda sem medição. As correções propostas estão no [backlog](TODO.md).

## KI-001 — Acessibilidade e interação no upload

- **Tipo, severidade, versão e estado.** Defeito confirmado, alta, `1.0.0`, aberto.
- **Descrição.** O seletor de arquivos não recebe foco por teclado. A interface anuncia arrastar e soltar sem tratar esse evento. O seletor de padrão também não tem rótulo associado.
- **Reprodução.** No Chromium, abra a página e avance por Tab. Em outra tentativa, solte um DOCX fictício na área indicada.
- **Esperado.** O usuário consegue selecionar com teclado ou usar a interação indicada. O padrão tem nome acessível.
- **Observado.** O foco começa no seletor de padrão. Soltar o arquivo não seleciona o DOCX nem habilita o botão. O seletor de padrão tem zero rótulos associados.
- **Solução temporária.** Clicar na área de upload com um ponteiro abre o seletor de arquivos.
- **Correção planejada.** v1.1, controles acessíveis, tratamento de `drop`, rótulos e estados anunciados. [Interface](../index.html) · [Eventos](../script.js) · [Auditoria](SESSION_LOG.md#session-0001--auditoria-técnica-da-main)

## KI-002 — Rolagem horizontal com nomes longos

- **Tipo, severidade, versão e estado.** Defeito confirmado, alta em telas estreitas, `1.0.0`, aberto.
- **Descrição e reprodução.** Selecionar, a 320 px, um DOCX fictício com nome composto por 200 letras sem espaços e extensão `.docx`.
- **Esperado.** O nome se ajusta ao cartão e a largura do documento acompanha a viewport.
- **Observado.** A largura do documento aumentou de 320 para 1.483 px no Chromium. Com um nome curto o cartão coube em 320, 375, 768 e 1280 px.
- **Solução temporária.** Usar nomes de arquivo mais curtos.
- **Correção planejada.** v1.1, permitir quebra de nomes longos e validar a tela em múltiplas larguras. [Renderização do nome](../script.js#L14-L28) · [Auditoria](SESSION_LOG.md#session-0001--auditoria-técnica-da-main)

## KI-003 — Perda de estrutura do DOCX

- **Tipo, severidade, versão e estado.** Limitação conhecida e confirmada, alta, `1.0.0`, aberta.
- **Descrição e reprodução.** Formatar um DOCX fictício com tabela, imagem, trecho em itálico, `Heading3` e uma quebra explícita de página. Comparar as partes do OOXML.
- **Esperado para v1.3.** Preservar os elementos no escopo e comunicar eventuais perdas.
- **Observado.** O conteúdo textual da célula vira parágrafo. Imagem e itálico somem, a quebra de página vira quebra de linha e `Heading3` vira `Heading2`. O modelo intermediário também não representa listas, destinos de links, cabeçalhos, rodapés nem estilos originais completos.
- **Solução temporária.** Guardar o original e usar a saída como reconstrução textual quando a estrutura original tiver importância.
- **Correção planejada.** Informar a limitação na v1.1 e avaliar a preservação estrutural na v1.3. [Analisador](../analisarDocx.js#L32-L55) · [Gerador](../formatDocx.js#L24-L51) · [Auditoria](SESSION_LOG.md#session-0001--auditoria-técnica-da-main)

## KI-004 — Capa vazia e perfis parciais

- **Tipo, severidade, versão e estado.** Limitação conhecida e confirmada, média, `1.0.0`, aberta.
- **Descrição e reprodução.** Formatar um documento ABNT fictício com todos os campos de capa vazios e abri-lo no LibreOffice. A capa sempre é criada e os perfis são conjuntos fixos de parâmetros.
- **Esperado para a evolução.** Comportamento explícito para capa e paginação, com regras acadêmicas vinculadas às referências adotadas.
- **Observado.** O exemplo ABNT teve primeira página em branco e corpo numerado a partir de 2. Nos exemplos APA e Personalizado com autor, o cabeçalho com o autor apareceu na capa e no corpo. A classificação heurística também pode interpretar uma lista numerada como título, por tratar numeração textual como sinal de seção.
- **Solução temporária.** Preencher a capa quando desejada e revisar a estrutura acadêmica e a paginação no editor de destino.
- **Correção planejada.** Formalizar opções de capa e numeração na v1.2 e validar requisitos acadêmicos na v1.4. [Classificação](../analisarDocx.js#L5-L29) · [Capa e seções](../formatDocx.js#L53-L101)

## KI-005 — DOCX varia entre execuções

- **Tipo, severidade, versão e estado.** Limitação confirmada, alta quando há requisito de igualdade binária, `1.0.0`, aberta.
- **Descrição e reprodução.** Gerar dois DOCX independentes com a mesma entrada fictícia e as mesmas opções, em instantes diferentes. Comparar SHA-256 e as partes descompactadas.
- **Esperado.** Um contrato de determinismo explícito para conteúdo, metadados e, se exigido, arquivo binário.
- **Observado.** Os hashes diferiram. A única parte descompactada diferente no exemplo foi `docProps/core.xml`, com datas de geração distintas.
- **Solução temporária.** Para comparar a formatação, inspecionar as partes OOXML relevantes e desconsiderar datas de geração.
- **Correção planejada.** Definir o contrato na v1.2. Se incluir igualdade binária, validar também metadados e ordem e datas das entradas do pacote. [Empacotamento](../formatDocx.js#L81-L101) · [Auditoria](SESSION_LOG.md#session-0001--auditoria-técnica-da-main)

## KI-006 — Limites de recursos do processamento

- **Tipo, severidade, versão e estado.** Risco a investigar, alta em instalação compartilhada, `1.0.0`, aberto.
- **Descrição.** O upload tem limite comprimido de 20 MiB. A rota concatena o arquivo em memória e o entrega ao leitor. A inspeção encontrou ausência de orçamento explícito da aplicação para bytes descompactados, quantidade de entradas, trabalho simultâneo e tempo do processamento.
- **Verificação.** Inspeção da rota e do analisador. O impacto de arquivos inflados ou cargas simultâneas não foi medido.
- **Esperado.** Consumo previsível e rejeição controlada quando os limites de processamento forem atingidos.
- **Observado.** A implementação limita o multipart recebido. Os limites do documento expandido e da concorrência permanecem indefinidos no aplicativo.
- **Solução temporária.** Restringir o acesso a um ambiente individual ou a fontes de documentos confiáveis enquanto os limites são avaliados.
- **Correção planejada.** Sugestão para avaliação antecipada, antes de ampliar o processamento na v1.3. [Rota](../server.js#L26-L77) · [Analisador](../analisarDocx.js#L39-L55)

## KI-007 — Exposição da porta e política HTTP

- **Tipo, severidade, versão e estado.** Configuração confirmada com risco dependente da implantação, alta em rede compartilhada, média para uso individual, `1.0.0`, aberta.
- **Descrição e verificação.** Com `npm start`, a escuta observada foi `*:3001`. A resposta HTTP trouxe `Access-Control-Allow-Origin: *`. A rota de download não define `Cache-Control: no-store`.
- **Esperado.** Endereço de escuta, origens aceitas e cache do documento devem refletir o modo de execução e ser documentados.
- **Observado.** A interface usa a mesma origem, enquanto o servidor aplica CORS amplo. Se hospedado em outra máquina, o upload é transmitido a essa máquina.
- **Solução temporária.** Executar em máquina individual e restringir o acesso à porta pelo ambiente. Acessar pela origem local.
- **Correção planejada.** Avaliar loopback por padrão, retirada de CORS amplo e política de cache e acesso por modo de implantação. [Configuração do servidor](../server.js#L9-L15) · [Download e escuta](../server.js#L73-L85)

## KI-008 — Artefatos legados e lacunas de validação

- **Tipo, severidade, versão e estado.** Débito confirmado, média, `1.0.0`, aberto.
- **Descrição e verificação.** `.next` contém 37 arquivos gerados, aproximadamente 14 MiB, versionados apesar de o produto executar via Express. O manifesto não declara `engines`. A CI não verifica paridade do CSS gerado nem interação no navegador. A cobertura do backend não implica cobertura da interface e os DOCX de teste são, em sua maioria, gerados com a mesma biblioteca que produz a saída. O favicon versionado está vazio.
- **Esperado.** Checkout com os artefatos necessários, runtime documentado e validação suficiente para os fluxos suportados.
- **Observado.** A CI verifica instalação, lint, testes Node.js e uma página HTTP. A regeneração local de CSS foi idêntica, com aviso de `caniuse-lite` desatualizado.
- **Solução temporária.** Seguir o runtime da CI, regenerar e comparar o CSS quando houver mudanças e complementar a validação com browser e editor de documentos.
- **Correção planejada.** Sugestões para v1.1 e fixtures independentes na v1.3. [Árvore da base](https://github.com/Sallmonella0/Formatador-texto/tree/1875ba3fb55a34a8294113dfbb9c521822ccdc6f) · [Manifesto](../package.json) · [Workflow](../.github/workflows/ci.yml)

## KI-009 — Divergência no fluxo de Auto-merge

- **Tipo, severidade, versão e estado.** Divergência de processo confirmada, média, base documental do PR #2, aberta.
- **Descrição e verificação.** O `AGENTS.md` prevê Auto-merge para PR com requisitos pendentes. Nesta sessão há restrição explícita a merge automático. A opção do GitHub estava habilitada no repositório durante a auditoria.
- **Esperado.** Instruções de integração e autorização da tarefa alinhadas.
- **Observado.** A regra padrão e a restrição da tarefa precisam ser lidas em conjunto.
- **Solução temporária.** Seguir a restrição explícita, sem habilitar Auto-merge. Conferir CI e proteções antes de qualquer integração direta autorizada pelo PR.
- **Correção planejada.** Esclarecer a política com o mantenedor em tarefa própria. [AGENTS.md](../AGENTS.md) · [ADR-0004](DECISIONS.md#adr-0004--integrar-mudanças-por-branches-e-prs)

## KI-010 — Substituição de fontes na conversão

- **Tipo, severidade, versão e estado.** Limitação observada no ambiente de teste, média, DOCX `1.0.0` aberto no LibreOffice, aberta para avaliação na v1.5.
- **Descrição e reprodução.** Abrir ou converter localmente amostras fictícias dos perfis ABNT, APA e Personalizado no LibreOffice. Comparar as fontes declaradas no DOCX com as fontes incorporadas no PDF de validação.
- **Esperado para v1.5.** Fontes e paginação previsíveis em um ambiente de renderização controlado.
- **Observado.** O LibreOffice do ambiente substituiu Times New Roman, Arial e Calibri por Liberation Serif, Liberation Sans e Carlito, respectivamente. As amostras simples mantiveram a paginação a partir de 2 no corpo. A fidelidade em outros ambientes e arquivos complexos continua desconhecida.
- **Solução temporária.** Conferir a saída no editor de destino com as fontes autorizadas disponíveis.
- **Correção planejada.** Avaliar o renderizador local e fixar uma política de fontes e substituições antes de comprometer a fidelidade visual. [Perfis](../formatDocx.js#L6-L21) · [Roadmap](../ROADMAP.md#15--pré-visualização-e-pdf)
