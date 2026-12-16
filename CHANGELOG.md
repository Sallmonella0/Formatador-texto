# Changelog

Mudanças verificáveis registradas conforme [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/). `1.0.0` identifica a versão declarada no código. O histórico consultado não contém uma tag ou release publicada para essa versão.

## [Não lançado]

### Adicionado

- Memória técnica do FORMARE com contexto, roadmap, decisões, histórico de sessões, tarefas e problemas conhecidos.

### Alterado

- Instruções de continuidade entre sessões acrescentadas ao [`AGENTS.md`](AGENTS.md).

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
