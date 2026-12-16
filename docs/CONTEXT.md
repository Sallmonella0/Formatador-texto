# FORMARE — Contexto do projeto

FORMARE é a identidade planejada para o Formatador-texto, um formatador de documentos acadêmicos em DOCX. Seu objetivo é aplicar regras de formatação e devolver um novo DOCX preservando o conteúdo textual. A interface faz referência a monografias e TCCs. O público-alvo formal ainda precisa ser confirmado. [Interface atual](../index.html)

## Situação do projeto

| Campo | Estado verificado |
| --- | --- |
| Versão declarada | `1.0.0` no [manifesto](../package.json). A consulta de 16/12/2026 não encontrou tags nem releases no GitHub. |
| Base funcional em `main` | `1875ba3` foi a revisão de referência desta documentação. O [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1) integrou o processamento local e a CI. O [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2) registrou o fluxo de integração. |
| Memória técnica | Integrada no [PR #3](https://github.com/Sallmonella0/Formatador-texto/pull/3). A revisão de lacunas e a inclusão da v1.0.1 estão registradas na [SESSION-0003](SESSION_LOG.md#session-0003--complementação-da-memória-técnica). |
| Desenvolvimento de produto | A estabilização v1.0.1 e a identidade visual v1.1 estão planejadas. A tela ainda corresponde ao Formatador-texto original. |
| Versões planejadas | Estabilização técnica na `1.0.1`, evolução da `1.1` à `1.5` e publicação online em avaliação para a `2.0`. [Roadmap](../ROADMAP.md) |
| CI conhecida na base | `CI Formatador` ativo, com o job obrigatório `formatador-docx`. O job no Ubuntu usa Node.js 24 e executa instalação limpa, lint, testes e verificação HTTP. [Workflow](../.github/workflows/ci.yml) · [Execução da base](https://github.com/Sallmonella0/Formatador-texto/actions/runs/49815192393) · [Ruleset](https://github.com/Sallmonella0/Formatador-texto/rules/29701486) |

## Arquitetura e fluxo

| Caminho | Responsabilidade |
| --- | --- |
| [`index.html`](../index.html), [`script.js`](../script.js), [`public/`](../public/) | Interface HTML e JavaScript sem framework. Seleção do arquivo e das opções, envio à mesma origem e download da resposta. CSS local gerado com Tailwind 3. |
| [`server.js`](../server.js) | Servidor Express 4 em Node.js. Serve a interface e recebe `POST /formatar`. Formidable lê o multipart de um DOCX de até 20 MiB em memória. A rota valida extensão, opções e presença de texto. |
| [`analisarDocx.js`](../analisarDocx.js) | Mammoth lê parágrafos. Estilos reconhecidos do Word têm precedência sobre heurísticas para títulos, subtítulos e citações. Cada parágrafo vira um par `{ texto, tipo }`. |
| [`formatDocx.js`](../formatDocx.js) | A biblioteca `docx` reconstrói capa, corpo e paginação e gera o arquivo para download. Os perfis disponíveis são ABNT, APA e Personalizado. |
| [`tests/`](../tests/), [`.github/workflows/`](../.github/workflows/) | Testes unitários e HTTP com `node:test`, fixtures sintéticas, inspeção de OOXML e integração contínua. |
| [`.next/`](../.next/) | Artefatos legados de build, ainda versionados. O ponto de entrada da aplicação é `server.js`. |

O fluxo conserva texto, ordem dos parágrafos, caracteres especiais, tabulações e quebras de linha dentro do escopo coberto. A saída é reconstruída a partir de texto e perde elementos ricos, como imagens e tabelas. Os três perfis são predefinições parciais, e a seção de capa é sempre criada. O processamento ocorre no servidor que hospeda a aplicação. Em uma execução na própria máquina, o arquivo permanece nela durante o fluxo observado. [Limitações e riscos](KNOWN_ISSUES.md)

## Executar e validar

Use Node.js 24. Com o servidor iniciado, acesse `http://localhost:3001`.

```sh
npm ci
npm start
```

```sh
npm run lint
npm test
npm run build:css
```

`npm run build:css` regenera `public/styles.css` e é usado quando as classes da interface mudam. Os testes usam apenas documentos fictícios. [Scripts e dependências](../package.json)

## Restrições e continuidade

- Processamento local e determinístico, sem IA nem APIs externas para documentos. A igualdade byte a byte dos DOCX é uma pendência separada da classificação determinística.
- Preservação das funcionalidades existentes e compatibilidade com Node.js 24. Trabalho em branch e PR, com proteção da `main`, sem push direto nem bypass. Respeite a restrição de merge da tarefa e consulte [as regras do repositório](../AGENTS.md).
- Última atividade funcional verificada na base auditada foi o PR #1. A próxima etapa, quando autorizada, é a [v1.0.1](../ROADMAP.md#101--estabilização-técnica), para definir limites de processamento e a política de privacidade e validar falhas, antes de avançar para a experiência de upload da v1.1.
- Consulte as [decisões técnicas](DECISIONS.md), as [tarefas](TODO.md), os [problemas conhecidos](KNOWN_ISSUES.md), o [roadmap](../ROADMAP.md) e o [changelog](../CHANGELOG.md).
