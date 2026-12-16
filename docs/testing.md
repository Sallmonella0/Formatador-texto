# Testes do FORMARE

## Reproduzir

Use Node.js 24 e instale as dependências com `npm ci`.

| Verificação | Comando |
| --- | --- |
| Lint | `npm run lint` |
| Suíte Node.js | `npm test` |
| Unidade ou integração HTTP | `npm run test:unit` ou `npm run test:integration` |
| Cobertura do servidor e do núcleo DOCX | `npm run test:coverage` |
| CSS gerado | `npm run build` e `git diff --exit-code -- public/styles.css` |
| Navegadores | `npx playwright install` e `npm run test:e2e` |
| Chromium apenas | `npm run test:e2e -- --project=chromium` |
| Capturas | `npm run capture:ui` |

Em Linux, `npx playwright install --with-deps chromium` instala Chromium e as dependências de sistema exigidas pelo Playwright. Para usar um Chromium disponível localmente, informe seu executável em `FORMARE_CHROMIUM_PATH`. A suíte inicia o aplicativo em uma porta efêmera de loopback e usa arquivos fictícios.

## Validação da 1.1.0

- Node.js 24.22.3. A base `aa23486` passou em 52 testes, lint, inicialização HTTP e upload e download real de um DOCX sintético. A implementação da 1.1.0 passou em 53 testes Node.js, incluindo os 52 da base. A cobertura do backend mediu 98,20% de linhas, 93,40% de ramos e 92,98% de funções. O CSS regenerado coincidiu byte a byte com o versionado.
- Chromium 156.0.8078.79. Os 11 testes passaram, com zero falhas ou ignorados, assim como os 53 testes Node.js. A suíte Playwright verifica seleção por teclado, arraste, troca e remoção, rótulos e foco, anúncios, recuperação após rejeição, prevenção de envio duplicado, preferências, contraste da ação principal e movimento reduzido. Os fluxos ABNT, APA e Personalizado verificam o DOCX baixado, incluindo fonte e conteúdo. Os cenários de upload e download usam `POST /formatar` real.
- Os dez exemplos fictícios tiveram geração reproduzível e retornaram DOCX íntegro em um envio HTTP real.
- O teste de largura cobre 320, 360, 390, 412, 768, 1024, 1280, 1366, 1440, 1920 e 2560 px. O zoom é exercitado por escala CSS e por viewport reduzida. A captura móvel usa emulação de 390 × 844 em Chromium.
- O ambiente local bloqueou o CDN de navegadores do Playwright. Firefox e WebKit têm projetos na configuração, com verificação pendente em ambiente com os binários instalados.
- O job obrigatório `formatador-docx` agrega instalação, lint, testes Node.js, CSS, verificação HTTP e a suíte Chromium. [Workflow](../.github/workflows/ci.yml)

## Capturas reproduzíveis

[Abertura](capturas/documento.png) · [Formatação em desktop](capturas/desktop.png) · [Configuração da capa](capturas/configuracoes.png) · [Exportação](capturas/exportacao.png) · [Formatação em celular](capturas/mobile.png)

As telas resultam de interações com o aplicativo executado localmente. O desktop foi capturado a 1366 × 768 px. A captura de celular mostra a página inteira em uma viewport de 390 px de largura. As amostras no [roteiro manual](../examples/) permitem repetir a validação em um editor.
