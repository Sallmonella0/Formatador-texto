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

## Validação da 1.3.1

A base reproduzida foi `72d3636`, da versão 1.3.0. O ensaio usou Node.js 24, `npm start` e arquivos baixados por `POST /formatar`. O pedido usou cada um dos valores de `modo` com `config: {"versao":1,"base":"abnt","capa":false,"folhaRosto":false}`. Após a reprodução inicial com `revisao: {}`, a comparação foi repetida com a escolha `original` em todos os IDs de ambiguidade devolvidos por cada versão. A 1.3.1 recebeu também seu token de revisão, a escolha `original` em todas as regiões e nenhuma seção física inteira selecionada.

| Modo | Capa e pré-textuais na 1.3.0 → 1.3.1 | Sumário na 1.3.0 → 1.3.1 | Corpo na 1.3.1 |
| --- | --- | --- | --- |
| Conservador | 36 → 36 pt. Capa e duas regiões pré-textuais intactas antes e depois. | 17 → 17 `Heading1`. As 16 entradas já eram preservadas. | Sem ajustes explícitos, as 24 partes mantiveram os bytes. |
| Acadêmico | 36 → 36 pt. As duas regiões pré-textuais passaram de 7/9 e 18/20 para 9/9 e 20/20 parágrafos intactos. | 17 → 17 `Heading1`. As 16 entradas já eram preservadas. | Os 12 títulos numerados reais mantiveram sua hierarquia. |
| Completo | 12 → 36 pt. Capa de 3/10 para 10/10 parágrafos intactos, incluindo a quebra. As duas regiões pré-textuais ficaram intactas. | 29 → 17 `Heading1`. As 12 promoções indevidas foram eliminadas e os 16 parágrafos de resultado ficaram intactos. | Os 12 títulos numerados reais foram preservados. Um parágrafo comum elegível recebeu `FormareCorpo`, Times New Roman 12 e entrelinhas de 1,5. |

Nos três downloads da 1.3.1, a ordem do texto, instruções e aninhamento de campos, destinos, definições de estilos antigos e orientação retrato–paisagem–retrato foram preservados. Foram verificadas cinco tabelas, seis propriedades de mesclagem, duas imagens com bytes iguais e posições de ancoragem preservadas, um gráfico, uma equação, uma nota, um comentário, revisões, listas, referências, marcadores e faixas. As relações originais ficaram intactas. O Acadêmico alterou apenas `word/document.xml` e o Completo alterou também `word/styles.xml`. A segunda passagem manteve as contagens de parágrafos, títulos, campos e seções.

No LibreOfficeDev 26.8.0.0.alpha0 os arquivos abriram com 18 páginas nesta amostra. O título da capa manteve 36 pt nos três modos da 1.3.1. No Acadêmico e no Completo, a origem visual passou de aproximadamente (74, 191) pt no original para (85, 204) pt pela geometria compartilhada. Em cópias de trabalho, **Atualizar todos os índices** produziu 17 entradas navegáveis distintas, com a mesma sequência e destinos das páginas 2 a 18 no original e nas seis saídas. O Writer inclui o cabeçalho do sumário no recálculo deste caso. Os downloads da 1.3.1 mantêm as 16 entradas de cache. A atualização na 1.3.0 também ficou sem duplicações neste editor. [Limitações](limitations.md)

Na amostra sintética no modo Completo, a base produziu quatro parágrafos `Heading1` onde eram esperados dois. A capa sintética perdeu tamanho, cor, alinhamento e espaçamento no Completo. O teste automatizado compara parágrafos e propriedades nas partes WordprocessingML baixadas. [Fixture](../tests/fixtures/protecao.js) · [Teste HTTP](../tests/integration/protecao.test.js) · [Comparações visuais](preservacao.md#comparações-visuais-da-131)

No Node.js 24.22.3 passaram os 137 testes Node.js, instalação limpa, lint, build, paridade do CSS e as verificações HTTP com `npm start`. O Chromium 156 passou os 24 cenários, incluindo revisão por teclado e larguras móveis de 320 e 390 px. Os 24 cenários de cada projeto Firefox e WebKit pararam antes das asserções por ausência dos executáveis. Os espelhos de instalação retornaram HTTP 403. O Microsoft Word para Windows segue como validação manual.

```sh
npm ci
npm run lint
npm test
npm run test:coverage
npm run build
git diff --exit-code HEAD -- public/styles.css
npm run test:e2e
npm start
```

Em outro terminal, valide o servidor em loopback e a integridade do download com uma amostra fictícia. [Contrato HTTP](api.md)

```sh
curl --fail-with-body http://127.0.0.1:3001/configuracao
curl --fail-with-body -F 'file=@examples/01-simples.docx' \
  -F 'options={"modo":"completo","config":{"versao":1,"base":"abnt","capa":false,"folhaRosto":false}}' \
  -o formatado.docx http://127.0.0.1:3001/formatar
unzip -t formatado.docx
```

### Validação manual no Word para Windows

1. Em Windows com Node.js 24 e Word de desktop, inicie a versão a testar com `npm start` e use o navegador em `http://127.0.0.1:3001`. Abra cópias locais do original e dos três downloads. Use a mesma entrada, predefinição, modos e opções na 1.3.0 e na 1.3.1. Para a comparação principal, deixe a geração de capa e folha de rosto desativada e mantenha as escolhas padrão na revisão.
2. Em cada cópia ainda sem atualização de campos, compare capa, folha de rosto e elementos pré-textuais. Confira o estilo e as propriedades diretas de título, autoria, tamanho, destaque, alinhamento, espaçamento e quebra. Inspecione as margens na seção física correspondente. No modo Completo, confira um parágrafo de corpo elegível com formatação esperada e a hierarquia dos títulos reais no **Painel de Navegação**.
3. Pressione **Alt+F9** para conferir as instruções do sumário e, quando existirem, das listas de figuras e tabelas. Volte à exibição dos resultados e siga os vínculos com **Ctrl+clique**, incluindo a primeira e a última entrada e entradas com referências aninhadas. Registre as contagens e os destinos antes de recalcular campos.
4. Em novas cópias descartáveis do original e de cada saída, selecione o sumário e use **Referências → Atualizar Sumário**, escolhendo a atualização de todo o sumário. Compare sequência, níveis, contagem, duplicações, números de página e destinos com o original atualizado no mesmo Word. Atualize listas automáticas separadamente. Preserve os downloads iniciais para comparar o campo mantido e o campo recalculado.
5. Verifique as tabelas e células mescladas, as imagens e âncoras, gráfico, equação, nota de rodapé, comentários, revisões, marcadores, lista, referências, cabeçalhos e rodapés. Confira o percurso retrato, paisagem e retorno a retrato. Registre a versão do Word e as fontes disponíveis. Julgue alterações de paginação pela continuidade do conteúdo e pelas propriedades de cada seção.
6. Reenvie cada download no mesmo modo e confira se títulos, campos, folhas e seções se repetem indevidamente. Faça uma rodada com preservação da seção da capa e outra com adição de capa autorizada. Em caso de troca de arquivo na revisão, confira que as seleções anteriores foram descartadas antes de baixar.
