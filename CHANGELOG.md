# Changelog

Mudanças verificáveis registradas conforme [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/). As versões abaixo identificam o manifesto do projeto.

## 1.1.0 — Identidade e experiência FORMARE

### Adicionado

- Identidade grafite e vermelha, símbolo original, fontes locais, tema do sistema, tema claro, modo compacto e favoritos.
- Fluxo responsivo em quatro etapas com seleção por teclado e arraste, resumo do perfil, campos de capa e exportação DOCX.
- Avisos de privacidade e de perda de estrutura, guia de uso, amostras sintéticas e capturas reais da interface.
- Testes Playwright e verificação da paridade do CSS no check `formatador-docx`. [Testes](docs/testing.md)

### Alterado

- Node.js 24 declarado no manifesto. A interface consulta o limite efetivo de upload em uma rota local.
- Organização da rota de formatação e política de conteúdo explícita para formulários, objetos e recursos. [API HTTP](docs/api.md)
- Memória técnica do FORMARE e instruções de continuidade registradas na série 1.0. [Histórico](docs/SESSION_LOG.md)

### Removido

- Artefatos gerados de `.next` e favicon legado vazio.

## 1.0.1 — Estabilização técnica

### Segurança

- Escuta individual em loopback, validação de origem, remoção de CORS amplo, download sem cache e erros sem conteúdo privado.
- Limites de upload, expansão, partes, memória, concorrência, tempo e saída. Verificação de integridade antes da leitura pelo Mammoth.

### Alterado

- Execução em processo descartável, com interrupção efetiva e recuperação da vaga. Mensagens de envio e download em português.
- Busboy substitui Formidable, yauzl valida o pacote e JSZip passa a dependência de produção. Os três perfis e a rota permanecem compatíveis.

### Adicionado

- 25 testes de limites, privacidade, falhas e recuperação. [Configuração e operação](docs/CONTEXT.md#operação-individual)

## 1.0.0 — Base funcional registrada em 2026-12-16

### Adicionado

- Classificação local de parágrafos por estilos do Word e regras textuais. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1)
- Testes automatizados do processamento DOCX e workflow **CI Formatador** no GitHub Actions. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1)
- Instruções de integração, checks obrigatórios e proteção da `main`. [PR #2](https://github.com/Sallmonella0/Formatador-texto/pull/2)

### Alterado

- A aplicação passou a receber e processar o DOCX em memória, com limite de 20 MiB, servir os estilos localmente e usar a mesma origem para o upload. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1)

### Corrigido

- Numeração das páginas após a capa, aplicação de Calibri 13 no perfil Personalizado, cor dos títulos e preservação de espaços, acentos, ordem dos parágrafos, quebras de linha e tabulações. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1)

### Removido

- Integração com Gemini, dependência `@google/generative-ai` e configuração correspondente do código ativo. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1)

### Segurança

- Nome de arquivo exibido como texto. A leitura do DOCX desativa acesso externo a arquivos e ignora mapas de estilo embutidos. [PR #1](https://github.com/Sallmonella0/Formatador-texto/pull/1)
