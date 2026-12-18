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
- **Estado.** Aceita.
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

## ADR-0007 — Limitar um pedido de cada vez no servidor individual

- **Data e estado.** 2026-12-16, aceita para 1.0.1. [T-007](TODO.md#concluídas)
- **Decisão.** Reservar uma vaga antes do multipart e mantê-la até a conclusão ou interrupção do download. Busboy substitui Formidable para contar o envelope e os campos durante o fluxo e limitar a cópia em memória. Um processo Node descartável valida e converte cada documento. Um timer no próprio leitor seria insuficiente durante trabalho síncrono. Um processo permite observar memória residente separada e encerrar também o trabalho nativo. Há um custo de inicialização e cópia por IPC.
- **Integridade.** Yauzl percorre o diretório de forma sequencial antes de inflar as partes. Verificamos quantidade, soma, unicidade, criptografia, tamanho real e CRC. JSZip passou de dependência de desenvolvimento para produção para remontar em memória as partes validadas sem compressão. Assim o leitor recebe apenas essas partes. A validação do pacote não certifica conformidade integral com OOXML.
- **Recuperação.** O pai encerra o filho por prazo, excesso de RSS observado no Linux ou desconexão. Aguarda o fechamento antes de liberar a vaga. O filho tem limite de old space, verifica o pico de RSS e roda com permissões de leitura do projeto, sem permissão de escrita. Saída padrão e de erro descartadas. A aplicação não configura dumps. Em ambientes sensíveis, desative dumps e proteja a memória de troca no sistema operacional.

### Medições e escolha dos limites

Amostras fictícias em Linux com 2 CPUs de cota, 8 GiB, Node 24.22.3. Uma execução por linha, da criação ao encerramento do filho, incluindo IPC. Pico observado via VmHWM em intervalos de 5 ms. Parágrafos numerados com oito repetições de uma frase de 44 caracteres, gerados com docx. Partes de mídia sintéticas sem referências, de bytes repetidos, recompactadas com DEFLATE. Os tempos orientam a configuração inicial e variam conforme máquina e estrutura do XML.

| Parágrafos | Mídia | Entradas | Bytes expandidos | Tempo | Pico do filho |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 30 | 0 | 20 | 33.406 | 327 ms | 65,5 MiB |
| 1.000 | 0 | 20 | 454.316 | 472 ms | 120,3 MiB |
| 3.000 | 12 MiB | 33 | 13.907.228 | 788 ms | 213,2 MiB |
| 5.000 | 16 MiB | 37 | 18.971.532 | 942 ms | 292,9 MiB |
| 100 | 900 KiB | 921 | 985.316 | 602 ms | 101,6 MiB |

Os 48 MiB expandidos comportam mais do dobro da maior amostra e as 1.024 entradas cobrem o caso com muitas partes pequenas. O orçamento de 512 MiB deixa cerca de 219 MiB acima do pico observado. Reservamos metade para a geração antiga do V8 e margem para buffers e bibliotecas nativas. Um pedido por vez evita multiplicar os picos em uso individual. Os 15 s de processamento acomodam máquinas mais lentas e os 30 s por transferência admitem 20 MiB a cerca de 0,67 MiB/s em loopback. A saída segue o teto de entrada para limitar a cópia entre processos. Os limites são independentes. Um XML denso pode atingir o teto de memória antes do limite de expansão.

O RSS é amostrado, sujeito a picos entre leituras. Fora do Linux ou sem acesso a /proc, a verificação pelo filho depende de seu event loop, inclusive a leitura do pico ao concluir. O heap limitado não cobre buffers nativos nem a memória do pai. Para um teto rígido de memória total seria necessário isolamento pelo sistema operacional. [Configuração](../limites.js)

## ADR-0008 — Privacidade por origem local

- **Data e estado.** 2026-12-16, aceita para 1.0.1. [T-008](TODO.md#concluídas)
- **Decisão.** Escutar em 127.0.0.1 e manter a porta 3001. Retirar cors, validar Host e Origin do navegador, restringir recursos da página à origem local e enviar no-store em /formatar. Clientes locais sem Origin continuam compatíveis. Erros públicos em português omitem detalhes internos.
- **Fronteira.** A interface envia o arquivo ao servidor local. O controle de origem não autentica processos locais. O modelo de permissões do Node 24 restringe escrita, sem garantir bloqueio de rede. O fluxo usa bibliotecas locais, leitura externa desativada e testes com conexões monitoradas. [Operação e limites](CONTEXT.md#operação-individual)

## ADR-0009 — Adotar o fluxo de quatro etapas em um servidor local

- **Data e estado.** 2026-12-16, aceita para 1.1.0. [T-005, T-006 e T-009](TODO.md#concluídas)
- **Decisão.** Montar Documento, Formatação, Configurações e Exportação na página servida pelo Express. Manter o arquivo e os campos de capa em memória no navegador durante o fluxo. Persistir apenas tema, densidade e favoritos. Servir CSS, fontes e SVG na mesma origem e oferecer o limite de upload efetivo em `GET /configuracao`.
- **Efeito.** O usuário pode avançar e voltar até a exportação sem enviar o arquivo antes de solicitar o download. Os três perfis existentes continuam resolvidos pelo servidor. A reorganização do adaptador HTTP conserva a operação em loopback e o contrato de formatação da ADR-0008.
- **Validação.** Concentrar a comparação do CSS e os testes de navegador no mesmo check obrigatório do servidor. [Arquitetura](architecture.md) · [Testes](testing.md) · [Workflow](../.github/workflows/ci.yml)

## ADR-0010 — Separar configuração reutilizável dos dados de exportação

- **Data e estado.** 2026-12-16, aceita para 1.2.0. [T-010 e T-011](TODO.md#em-andamento)
- **Contexto.** O mesmo documento pode usar estilos e dimensões distintos conforme a finalidade. As predefinições legadas também traziam comportamentos de capa e cabeçalho implícitos.
- **Decisão.** Usar uma configuração com versão, predefinição base e substituições por campo. Aplicar validação no servidor antes da geração e compartilhar o esquema com a interface. Converter centímetros, pontos e fatores de entrelinhas na geração OOXML. O caminho legado representa explicitamente as regras históricas e continua disponível para pedidos sem `config`. [Validação HTTP](../http/opcoes.js) · [Esquema](../public/configuracao.js) · [Unidades](../unidades.js)
- **Dados locais.** Guardar configurações reutilizáveis, tema, densidade e as escolhas de perfil no navegador. Os dados do documento e o texto livre de cabeçalho e rodapé pertencem à sessão e ao pedido de exportação. O JSON de perfil armazena a configuração e um nome. [Perfis e arquivos JSON](perfis.md)
- **Paginação.** Criar seções para elementos iniciais habilitados com conteúdo e para o corpo. Usar o campo PAGE, contar a partir do número inicial configurado e aplicar a visibilidade da primeira página à primeira seção. [Seções geradas](../secoesDocx.js) · [API](api.md)

## ADR-0011 — Comparar o conteúdo do pacote DOCX entre exportações

- **Data e estado.** 2026-12-16, aceita para 1.2.0. [KI-005](KNOWN_ISSUES.md#ki-005--docx-varia-entre-execuções)
- **Contexto.** A mesma entrada pode gerar ZIPs com bytes diferentes devido ao empacotamento e aos horários registrados pelo gerador.
- **Decisão.** Para a mesma entrada e configuração, verificar a integridade do ZIP, comparar o conjunto de nomes de todas as partes e exigir igualdade no conteúdo descompactado de cada uma. Em `docProps/core.xml`, normalizar somente os valores de `dcterms:created` e `dcterms:modified`, que registram o instante de exportação. Os cabeçalhos ZIP, as datas de suas entradas e a ordem física de compactação pertencem ao contêiner.
- **Alcance.** Diferenças de texto, ordem, estilos, estrutura, numeração ou relacionamentos resultam em falha. O teste usa duas exportações HTTP independentes da amostra de irrigação. [Teste de equivalência](../tests/integration/irrigacao.test.js)

## ADR-0012 — Editar o pacote de entrada validado

- **Estado.** Aceita em 2026-12-17 para T-012. Substitui a reconstrução textual da ADR-0002 no processamento HTTP. Mantém a configuração da ADR-0010, a comparação da ADR-0011 e o isolamento das ADRs 0007 e 0008.
- **Evidência.** No [experimento](experimento.md), a 1.2.0 manteve a ordem do texto mas perdeu as duas tabelas. O modelo limitado recuperou as tabelas simples, mas perdeu a lista e a mídia. A edição seletiva mudou quatro partes de cada entrada, acrescentou dois rodapés por arquivo e conservou todas as partes originais. As medianas de tempo e pico RSS foram 817,3 ms e 71,2 MiB na irrigação e 602,7 ms e 75,8 MiB na coleta. O custo maior cabe nos limites medidos nessas amostras.
- **Decisão.** Validar ZIP, XML e relações OPC antes de editar. Usar o gerador da 1.2 para obter propriedades de referência e elementos novos. Editar nós por namespace, sem juntar trechos nem redefinir estilos originais. Revalidar o pacote e os limites antes de devolver o arquivo. A prova de reconstrução fica restrita ao experimento.
- **Consequências.** Metadados e comentários sobrevivem e podem identificar autores. Recuos do corpo não se aplicam a tabelas, pois a inspeção no Writer revelou sobreposição. As orientações mistas e os campos de página existentes têm prioridade conforme a [política de seções](limitations.md). Revisão e exportação são pedidos independentes com uma vaga compartilhada. [Matriz](preservacao.md)

## ADR-0013 — Compartilhar o mapa de proteção entre revisão e edição

- Aceita para a 1.3.1. A edição percorre a estrutura XML por namespace e ordem de leitura antes de classificar parágrafos. Uma pilha acompanha campos complexos entre parágrafos e mantém o campo externo ativo ao fechar referências internas. A classificação recebe os limites de edição definidos pelo mesmo mapa que alimenta o diagnóstico.
- A proteção de campos automáticos aplica-se aos três modos. O aplicativo mantém os campos editáveis no leitor de destino, conserva os resultados e preserva definições de estilo de que dependem.
- Regiões pré-textuais são identificadas por evidência estrutural e de formatação. A escolha padrão conserva as regiões detectadas. Uma seleção de seção física abrange seu conteúdo e suas propriedades de página. Quando uma região ocupa parte da seção, o perfil pode alterar a geometria compartilhada.
- As escolhas por documento são verificadas contra o arquivo enviado e ficam na sessão de revisão. Perfis da 1.2 continuam usando a configuração versão 1. A autorização de geração adicional permite conservar a página inicial existente e acrescentar uma nova. [API](api.md#diagnóstico-modos-e-revisão) · [Testes](testing.md#validação-da-131)
