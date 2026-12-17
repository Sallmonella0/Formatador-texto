# Preservação do DOCX na 1.3.0

## Escolher o alcance da formatação

Em **Configurações**, selecione um modo antes de clicar em **Revisar DOCX**. O perfil define valores e o modo define onde aplicá-los. A revisão envia o DOCX ao servidor local. Leia os avisos, confira os trechos ambíguos e baixe a cópia em **Exportação**. Trocar o arquivo descarta a revisão.

| Modo | O que muda |
| --- | --- |
| Conservador, inicial | Só campos personalizados, dados habilitados e decisões da revisão. Sem ajustes e sem dados, as partes permanecem idênticas. Uma predefinição sozinha não reformata o corpo. |
| Acadêmico | Perfil e ajustes nos parágrafos com estilo reconhecido ou nível compatível. Preserva listas e parágrafos sem classificação explícita. |
| Completo | Perfil e ajustes no corpo compatível, inclusive parágrafos comuns sem estilo. Mantém a numeração e os recuos das listas. |

O estilo ou nível explícito orienta a categoria. Na falta deles, o modo Completo admite regras locais para títulos numerados, seções e citações. Linhas sem estilo em maiúsculas são ambíguas e não viram títulos automaticamente. A revisão oferece manter o original, aplicar Corpo ou escolher um dos três primeiros níveis. Uma categoria escolhida manualmente aplica aquele estilo do perfil mesmo no Conservador. A interface inicia a decisão em manter o original.

Nos três modos, o aplicativo conserva as células, os trechos com estilo de caractere, os vínculos e as revisões. Mantém a definição de cada estilo existente e usa propriedades locais para ajustar seus parágrafos. Ênfases diretas e quebras explícitas têm prioridade sobre o perfil. Propriedades não abrangidas pelo editor continuam no documento. Confira a [política de seções e limites](limitations.md).

Os ajustes explícitos substituem a base. O navegador conserva os campos editados nesta sessão, inclusive valores iguais aos padrões. Ao reabrir o JSON da 1.2, apenas as diferenças em relação à base permitem identificar personalizações. Para reaplicar todos os valores desse perfil, escolha Completo. A revisão e o modo ficam fora do JSON.

## Matriz de testes

A evidência vem da saída. Preservado significa que a propriedade verificada sobreviveu. Editável indica que o teste também comprova a mudança solicitada. Uma recusa impede a exportação.

| Recurso e amostra | Modo e pedido | Propriedade verificada | Resultado | Evidência |
| --- | --- | --- | --- | --- |
| Corpo e página da irrigação | Completo por compatibilidade, sem folhas iniciais | Georgia 11 pt, justificado, 360 de entrelinhas, recuos 0/0/709 e margens esquerda/direita/superior/inferior 1984/1134/1701/1134 em twips | Editável | [Download HTTP](../tests/integration/irrigacao.test.js) |
| Estrutura da mesma irrigação | Mesmo pedido e mesmos bytes | 52 blocos na ordem, tabela 6 × 4 por coordenada, níveis 1–3, ênfases específicas, lista ligada a definições, tabulação, quebras e marcador final | Preservado | [Teste conjunto e repetição](../tests/integration/irrigacao.test.js) |
| Tabela da irrigação | Completo, manter larguras | Colunas originais de 100 twips são estreitas demais no Writer. Controle de 2.000 twips legível | Preservado com limitação | [Inspeção](experimento.md) |
| Pacote manual com duas seções | Seis perfis distribuídos pelos três modos, fonte Georgia | Título, legenda, células mescladas e aninhadas, bordas, alinhamento, listas multinível e reinício, orientações, duas linhas decorativas | Preservado | [Amostra](../tests/fixtures/estruturas.js) e [comparação](../tests/integration/preservacao.test.js) |
| Desenhos e referências do mesmo pacote | Mesmas seis exportações | Âncoras, dimensões, gráfico com dados literais, símbolos, matemática, marcadores, REF, link, notas, comentários, revisões, extensões, tipos, relações e hashes de partes intactas | Preservado | [Estruturas e SHA-256](../tests/integration/preservacao.test.js) |
| Folhas e paginação | Completo, quatro combinações, duas passagens | Contagem de seções, cabeçalho e rodapé originais, número inicial 1, visibilidade, recuos 709 e 720 independentes | Editável | [Segunda passagem](../tests/integration/preservacao.test.js) |
| PAGE preexistente | Posição solicitada diferente | Prioridade da faixa original e campo fragmentado sem duplicação | Preservado com limitação | [Seções](../tests/unit/faixas.test.js) |
| Coleta do Writer | Completo, Georgia 11 pt | PNG, link, tema, estilos de caractere, lista, mesclagem, quebra e duas páginas | Preservado | [Teste](../tests/integration/libreoffice.test.js) e [abertura](experimento.md) |
| Revisão, perfil 1.2 e resumo | Três modos, teclado, dois pares de recuos e download | Escolha de nível, troca de arquivo, recuperação, valores no OOXML e larguras 320, 390, 768 e 1366 | Editável | [Chromium](../tests/e2e/fluxo.spec.js) e [HTTP](../tests/integration/revisao.test.js) |
| Pacotes inseguros ou inconsistentes | Antes da aplicação de qualquer perfil | Criptografia, assinaturas, macros, dependências ativas, DTD, destinos inexistentes e IDs inválidos | Recusado | [Integridade](../tests/unit/integridade.test.js) |
| Microsoft Word, dados de gráficos em planilha incorporada e renderização de extensões proprietárias | Todos | Sem ensaio independente nesses ambientes ou formatos | Não verificado | [Limitações](limitations.md) |

## Capturas da aplicação

| Etapa | Desktop | Celular emulado |
| --- | --- | --- |
| Modo | [1366 px](capturas/modos-desktop.png) | [390 px](capturas/modos-mobile.png) |
| Revisão | [1366 px](capturas/revisao-desktop.png) | [390 px](capturas/revisao-mobile.png) |
| Resumo | [1366 px](capturas/resumo-desktop.png) | [390 px](capturas/resumo-mobile.png) |

Use `npm run capture:ui -- --preservacao` com Chromium. [Roteiro de testes](testing.md)
