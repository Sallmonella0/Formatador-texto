# Changelog

Mudanças verificáveis registradas conforme [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/). As versões abaixo identificam o manifesto do projeto.

## 1.3.1 — Proteção de campos e páginas iniciais

- Sumários e listas automáticas de figuras e tabelas são excluídos da formatação do corpo nos três modos. Seus campos, estilos, vínculos e resultados permanecem no DOCX. [Matriz](docs/preservacao.md)
- A revisão permite preservar regiões iniciais detectadas e seções físicas. A capa e a folha de rosto existentes ficam protegidas por padrão. Gerar uma folha adicional do mesmo tipo exige confirmação explícita. [Revisão](docs/preservacao.md#revisar-regiões-e-seções)
- O servidor verifica as escolhas da revisão contra a análise do arquivo reenviado. [API](docs/api.md#diagnóstico-modos-e-revisão)

## 1.3.0 — Preservação documental

- Edição seletiva do pacote original nos fluxos legado e versionado. A tabela, a lista automática e a quebra de página da irrigação sobrevivem no mesmo DOCX personalizado. [Matriz](docs/preservacao.md)
- Modos Conservador, Acadêmico e Completo, análise local antes do download e revisão de linhas ambíguas. [API](docs/api.md)
- Validação XML e OPC, recusa de pacotes assinados e recursos ativos incompatíveis. Comentários e metadados preservados podem identificar autores. [Privacidade](docs/privacy.md)

## 1.2.0 — Personalização de documentos e perfis

### Adicionado

- Editor de tipografia e parágrafos por estilo, com restauração por seção e amostra tipográfica.
- Geometria de página, margens espelhadas, cabeçalho, rodapé, numeração e capa e folha de rosto independentes.
- Predefinições Relatório técnico, Documento profissional e Escolar. Perfis locais editáveis com favoritos, padrão, última configuração e arquivos JSON versionados. [Perfis](docs/perfis.md)

### Alterado

- A rota de formatação admite configuração versionada e dados de exportação. Chamadas legadas com `style`, `title`, `author` e `institution` mantêm o fluxo compatível. [API HTTP](docs/api.md)
- A validação de opções HTTP, a resolução da configuração, as unidades e a geração de seções têm responsabilidades separadas. A equivalência entre exportações é verificada nas partes internas do DOCX. [Decisões](docs/DECISIONS.md#adr-0011--comparar-o-conteúdo-do-pacote-docx-entre-exportações)

### Corrigido

- A interface omite elementos iniciais vazios e respeita a hierarquia de títulos explícitos até o nível 5, incluindo `Heading3`.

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
