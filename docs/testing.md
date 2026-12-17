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

[Editor em desktop](capturas/editor-desktop.png) · [Editor em celular](capturas/editor-mobile.png)

O comando `npm run capture:ui` abre a aplicação local, duplica ABNT com o nome Relatório de campo e ajusta o perfil na interface. A captura em desktop usa viewport de 1366 × 768 px. A captura em celular usa emulação de iPhone 13 com viewport de 390 × 844 px. As imagens incluem o conteúdo abaixo da primeira tela. O parâmetro `-- --fluxo` acrescenta as outras etapas à captura. [Script de captura](../tests/e2e/capture.js) · [Roteiro com arquivos fictícios](../examples/)

## Validação da 1.2.0

| Recurso | Verificação | Evidência | Limitação |
| --- | --- | --- | --- |
| Perfis locais | Preferências migradas, restauração, nomes duplicados, reabertura, versão e limite UTF-8 do JSON | [Unidade](../tests/unit/perfis-locais.test.js) | A persistência depende do armazenamento do navegador. |
| Relatório de campo | Parágrafos em ordem, sem seção inicial vazia, com estilos e recuos aplicados | [Amostra de irrigação](../tests/integration/irrigacao.test.js) · [Estilos no OOXML](../tests/unit/estilos-v12.test.js) | A estrutura rica da entrada pode se perder. |
| Página e elementos iniciais | Dimensões, margens, campos PAGE, quatro combinações de folhas e nenhuma folha vazia na configuração moderna | [Testes OOXML](../tests/unit/secoesDocx.test.js) · [LibreOfficeDev](SESSION_LOG.md#session-0006--formare-120) | A renderização visual foi medida nas amostras fictícias. |
| Compatibilidade | Campos antigos e ausência de `options`, cabeçalho de autoria em APA e Personalizado e numeração histórica | [Amostra HTTP](../tests/integration/irrigacao.test.js) · [Referência do gerador](../tests/unit/estilos-v12.test.js) | A capa histórica pode ficar vazia. |
| Equivalência OOXML | Integridade, conjunto de partes e seus conteúdos, com horários de geração normalizados | [Teste de repetição](../tests/integration/irrigacao.test.js) · [ADR-0011](DECISIONS.md#adr-0011--comparar-o-conteúdo-do-pacote-docx-entre-exportações) | Bytes do contêiner ZIP podem variar. |
| Navegador | Downloads de perfis, gerenciamento local, teclado, foco e largura do editor | [Roteiros Playwright](../tests/e2e/) · [Capturas](#capturas-reproduzíveis) | Celular é emulado em navegador. |

- No Node.js 24.22.3 passaram `npm ci`, lint, 95 testes Node.js, cobertura, build, comparação byte a byte do CSS regenerado e inicialização com `npm start`. A verificação HTTP confirmou loopback, limite de 20 MiB, `Cache-Control: no-store` e resposta 403 a uma origem externa.
- A cobertura do servidor e do núcleo, incluindo os módulos compartilhados de configuração e perfis, atingiu 98,70% de linhas, 94,41% de ramos e 97,90% de funções. A interação da interface foi exercitada pela suíte de navegador.
- Os 18 testes passaram no Chromium 156. O editor foi exercitado em 320, 390, 768 e 1366 px, com zoom de 200%, nomes longos, interação por teclado e verificação de que as ações inferiores deixam o foco visível.
- Firefox e WebKit foram solicitados ao Playwright. Os binários estavam ausentes e os espelhos de instalação retornaram HTTP 403, impedindo o início dos cenários nos dois motores.
- O PR identifica o SHA validado remotamente e a situação da integração. [Registro da sessão](SESSION_LOG.md#session-0006--formare-120)

## Validação da 1.3.0

Em Node.js 24.22.3, a instalação limpa, lint, build, paridade do CSS e inicialização passaram. A página, o limite de 20 MiB e o download de um ZIP íntegro foram confirmados em loopback. Passaram 124 testes Node, sem falhas, cancelamentos ou ignorados. A cobertura foi de 97,44% das linhas, 91,07% dos ramos e 94,61% das funções medidas.

O comando completo de E2E passou nos 22 cenários do Chromium 156 e registrou 44 falhas ao iniciar os projetos Firefox e WebKit. Os dois executáveis estavam ausentes e o download dos binários recebeu HTTP 403. Os 44 cenários ficaram sem execução das asserções. O CI exige Chromium. O aviso de base Browserslist desatualizada não alterou o CSS.

Para reproduzir a prova do mesmo download execute `node --test tests/integration/irrigacao.test.js`. Para verificar mais estruturas, segunda passagem, revisão e DOCX de outra origem execute `node --test tests/integration/preservacao.test.js tests/integration/revisao.test.js tests/integration/libreoffice.test.js`. A abertura no Writer foi uma verificação independente da suíte Node. [Matriz e capturas](preservacao.md) · [Ensaio comparativo](experimento.md)
