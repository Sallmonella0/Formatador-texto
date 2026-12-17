# FORMARE — Contexto do projeto

FORMARE é um formatador local de documentos DOCX no repositório `Sallmonella0/Formatador-texto`. Seu objetivo é aplicar regras de formatação e devolver um novo DOCX preservando o conteúdo textual. A interface faz referência a monografias e TCCs. O público-alvo formal ainda precisa ser confirmado. [Interface atual](../index.html)

## Situação do projeto

| Campo | Estado verificado |
| --- | --- |
| Versão declarada nesta entrega | `1.3.0`. [Manifesto](../package.json) |
| Base inicial em `main` | A 1.3.0 partiu de `4639bd3` do [PR #7](https://github.com/Sallmonella0/Formatador-texto/pull/7). A 1.1.0 estava em `ba1c7a2`, sobre a estabilização da 1.0.1 em `aa23486`. O PR da 1.2.0 registra a integração. [PR #6](https://github.com/Sallmonella0/Formatador-texto/pull/6) · [PR #5](https://github.com/Sallmonella0/Formatador-texto/pull/5) · [Sessão da 1.2.0](SESSION_LOG.md#session-0006--formare-120) |
| Memória técnica | Integrada no [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3). A revisão de lacunas e a inclusão da v1.0.1 estão registradas na [SESSION-0003](SESSION_LOG.md#session-0003--complementação-da-memória-técnica). |
| Desenvolvimento de produto | O fluxo de quatro etapas abriga o editor de personalização e seis predefinições. [Guia e capturas](../README.md) · [Perfis](perfis.md) |
| Versões planejadas | Evolução da `1.4` à `1.5` e publicação online em avaliação para a `2.0`. [Roadmap](../ROADMAP.md) |
| CI conhecida na base | `CI Formatador` ativo, com o job obrigatório `formatador-docx`. O job no Ubuntu usa Node.js 24 e executa instalação limpa, lint, testes, paridade de CSS, verificação HTTP e Chromium. [Workflow](../.github/workflows/ci.yml) · [Ruleset](https://github.com/Sallmonella0/Formatador-texto/rules/29701486) |

## Arquitetura e fluxo

| Caminho | Responsabilidade |
| --- | --- |
| [`index.html`](../index.html), [`script.js`](../script.js), [`public/`](../public/) | Fluxo de Documento, Formatação, Configurações e Exportação em HTML e JavaScript sem framework. Preferências visuais e perfis no navegador. CSS compilado a partir de `styles/formare.css`. [Armazenamento de perfis](../public/perfis-locais.js) |
| [`server.js`](../server.js), [`http/opcoes.js`](../http/opcoes.js) | O Express serve a interface e as rotas `POST /analisar` e `POST /formatar`. Busboy lê o multipart em memória. A rota mantém uma vaga por pedido e a camada HTTP valida as opções antes do processo descartável. [Upload](../upload.js) · [Rota](../http/formatar.js) · [Isolamento](../isolamento.js) |
| [`public/configuracao.js`](../public/configuracao.js), [`unidades.js`](../unidades.js) | Esquema versionado e seis predefinições compartilhados pelo navegador e pelo servidor. Conversão para unidades de OOXML no gerador. |
| [`analisarDocx.js`](../analisarDocx.js), [`formatDocx.js`](../formatDocx.js), [`secoesDocx.js`](../secoesDocx.js) | O [editor seletivo](../preservar.js) usa classificação local e um modelo auxiliar de propriedades, folhas e paginação. [Arquitetura](architecture.md) [Coordenação e limite de saída](../trabalho.js) · [Pacote](../pacote.js) |
| [`tests/`](../tests/), [`.github/workflows/`](../.github/workflows/) | Testes unitários e HTTP com `node:test`, fixtures sintéticas, inspeção de OOXML, fluxos Playwright e comparação do CSS gerado na CI. |

O fluxo conserva texto, ordem dos parágrafos, caracteres especiais, tabulações e quebras de linha nos casos cobertos. A 1.3 edita o OOXML e mantém as tabelas e imagens nas [amostras verificadas](preservacao.md). A revisão envia o arquivo ao servidor local antes da exportação. Metadados preservados podem identificar autores. Capa e folha de rosto vazias são omitidas no fluxo versionado. Chamadas legadas mantêm a capa histórica. O processamento ocorre na mesma máquina que executa o servidor local. [API](api.md) · [Limitações](KNOWN_ISSUES.md)

## Operação individual

Abra http://127.0.0.1:3001 ou http://localhost:3001 na própria máquina. A porta pode ser ajustada em `.env` conforme [.env.example](../.env.example). O navegador envia o arquivo por HTTP para o servidor Node local, que faz a conversão em um processo isolado. A aplicação usa memória, sem persistir documentos, registrar campos pessoais ou enviar conteúdo a terceiros. O navegador recebe um download com Cache-Control: no-store. A cópia salva pelo usuário permanece no destino de download.

Os valores ficam em [limites.js](../limites.js). Ajustes são locais no código, com reinício e nova validação. Os testes injetam limites menores via `criarApp`. A interface lê o limite de upload em `GET /configuracao`. [API](api.md)

| Recurso | Padrão |
| --- | --- |
| Multipart | Um arquivo de até 20 MiB, um campo options de até 64 KiB e teto total de 20 MiB + 128 KiB |
| ZIP | 1.024 entradas e 48 MiB descompactados no total |
| Trabalho | Um pedido ativo, sem fila, desde o upload até o fim do envio |
| Processo filho | 256 MiB de old space, RSS de 512 MiB monitorado a cada 25 ms |
| Prazos | 30 s para upload, 15 s para processar e 30 s para download |
| Saída | Até 20 MiB |

A rota retorna JSON com o campo error. HTTP 400 indica formulário, opções ou arquivo inválido, ilegível ou vazio. 403 indica origem recusada, 408 envio expirado, 413 orçamento excedido, 503 vaga ocupada, 504 processamento expirado e 500 falha interna ou de geração. Após iniciar o download não é possível trocar o status HTTP. A conexão é encerrada em caso de falha ou prazo excedido. A interface orienta nova tentativa quando o envio ou a leitura da resposta falha. Um cliente desconectado não recebe resposta.

O serviço pressupõe uma máquina individual confiável. Para uso compartilhado seria necessário definir autenticação, autorização, TLS, origens permitidas, isolamento e cotas por usuário, controle de saída de rede e política de retenção, logs e exclusão. Não exponha esta instalação na rede. [Decisões e limites do isolamento](DECISIONS.md#medições-e-escolha-dos-limites)

## Executar e validar

Use Node.js 24. Com o servidor iniciado, acesse `http://localhost:3001`.

```sh
npm ci
npm start
```

```sh
npm run lint
npm test
npm run test:coverage
npm run build
npm run test:e2e
```

`npm run build` regenera `public/styles.css`. A suíte de navegador usa Playwright e os testes usam documentos fictícios. [Preparação e resultados](testing.md). [Scripts e dependências](../package.json)

## Restrições e continuidade

- Processamento local sem IA nem APIs externas para documentos. O determinismo é verificado por equivalência das partes OOXML. [ADR-0011](DECISIONS.md#adr-0011--comparar-o-conteúdo-do-pacote-docx-entre-exportações)
- Preservação das funcionalidades existentes e compatibilidade com Node.js 24. Trabalho em branch e PR, com proteção da `main`, sem push direto nem bypass. Respeite a restrição de merge da tarefa e consulte [as regras do repositório](../AGENTS.md).
- Os registros da 1.0.1, 1.1.0 e 1.2.0 cobrem estabilização, identidade visual e personalização. [Estabilização](SESSION_LOG.md#session-0004--estabilização-técnica) · [Identidade visual](SESSION_LOG.md#session-0005--formare-110) · [Personalização](SESSION_LOG.md#session-0006--formare-120)
- Consulte as [decisões técnicas](DECISIONS.md), as [tarefas](TODO.md), os [problemas conhecidos](KNOWN_ISSUES.md), o [roadmap](../ROADMAP.md) e o [changelog](../CHANGELOG.md).
