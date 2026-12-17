# Edição seletiva e reconstrução de DOCX

A edição seletiva preservou mais estruturas nas duas amostras. Ela exigiu mais tempo e memória nas condições medidas. A comparação serve à decisão de arquitetura da 1.3.0 e usa apenas arquivos fictícios.

## Amostras e método

- [Irrigação](../tests/fixtures/irrigacao.js) usa a biblioteca `docx`. Tem 16 partes, 52 parágrafos com texto, 24 células, três itens numerados e uma quebra de página explícita.
- [Coleta](../examples/coleta.docx) foi gerada a partir de [HTML sintético](../examples/coleta.html) pelo Writer/Web do LibreOfficeDev 26.8.0.0.alpha0. Tem 13 partes, 11 parágrafos com texto, cinco células, mesclagem horizontal, três itens numerados, imagem PNG, hyperlink e quebra de página explícita. Microsoft Word não estava disponível para criação ou reabertura.
- O [experimento](../examples/experimento.js) usa a 1.2.0 em `4639bd3`, uma reconstrução limitada e o processamento da 1.3.0 em modo Completo. A configuração pede ABNT sem folhas iniciais, corpo Georgia 11 pt justificado, entrelinhas 1,5, primeira linha 1,25 cm, recuos laterais zero e margens esquerda, direita, superior e inferior de 3,5, 2, 3 e 2 cm.
- O protótipo reconstrói parágrafos, trechos, tabulações, quebras e tabelas simples. Ele aplica as dimensões de corpo e margens, sem tentar reproduzir paginação, estilos por categoria, relacionamentos ou a validação integral da 1.3. O protótipo fica fora do servidor. Seu custo menor corresponde a um escopo menor.
- Em Linux, Node.js 24.22.3, cota de 2 CPUs e 8 GiB, cada combinação usou três processos independentes com 256 MiB de old space. A tabela registra a mediana do tempo de processamento em memória após carregar módulos e ler a entrada, e a mediana dos picos de RSS do processo até produzir a saída. O tempo exclui HTTP, inicialização, inspeção final e escrita em disco. Houve outras suítes em execução simultânea. A amostra pequena e a carga compartilhada limitam comparações de velocidade.

## Resultados

| Entrada | Estratégia | ms | RSS MiB | Partes idênticas / modificadas / ausentes / novas | Estruturas na saída |
| --- | --- | ---: | ---: | --- | --- |
| Irrigação | 1.2.0 | 546,4 | 64,2 | 10 / 6 / 0 / 4 | Sem tabela, lista ou quebra de página explícita |
| Irrigação | Modelo | 217,2 | 57,6 | 12 / 4 / 0 / 0 | Tabela e quebra, sem lista automática |
| Irrigação | Seletiva | 817,3 | 71,2 | 12 / 4 / 0 / 2 | Tabela 6 × 4, lista e quebra |
| Coleta | 1.2.0 | 590,1 | 63,0 | 0 / 11 / 2 / 9 | Sem tabela, lista, quebra de página explícita, imagem ou link |
| Coleta | Modelo | 465,5 | 53,2 | 0 / 11 / 2 / 5 | Tabela e quebra, sem mesclagem, lista, imagem ou link |
| Coleta | Seletiva | 602,7 | 75,8 | 9 / 4 / 0 / 2 | Tabela mesclada, lista, quebra, imagem e link |

A comparação usa os bytes descompactados, inclusive propriedades de criação, excluindo entradas de diretório. A coluna de partes separa as ausentes das modificadas. Na edição seletiva, as partes alteradas nas duas amostras foram `word/document.xml`, `word/styles.xml`, `word/_rels/document.xml.rels` e `[Content_Types].xml`. Os dois rodapés novos atendem à primeira página e às demais. Na coleta, as duas reconstruções removeram a mídia e o tema originais.

As três estratégias conservaram a sequência de parágrafos não vazios ao concatenar os nós de texto. Essa igualdade isolada ocultaria a perda das demais estruturas. Os testes complementares verificam [personalização efetiva e estrutura no mesmo download](../tests/integration/irrigacao.test.js) e [tabela, vínculos e bytes da coleta](../tests/integration/libreoffice.test.js).

## Inspeção de páginas

O Writer reabriu as entradas e as saídas. Para inspeção local, renderizamos as páginas com LibreOfficeDev 26.8.0.0.alpha0 em modo headless e conferimos visualmente as imagens das páginas. Esses arquivos temporários pertencem ao ensaio. O aplicativo continua exportando DOCX.

- **Coleta.** O original e a edição seletiva exibiram duas páginas. A primeira mostrou três itens numerados, ênfases, link, tabela com cabeçalho mesclado e imagem. A segunda manteve o marcador final e exibiu 2 no rodapé. A primeira não exibiu número. A 1.2.0 resultou em uma página. A inspeção intermediária revelou que aplicar recuo de corpo dentro de células estreitas sobrepunha texto. A correção mantém os parágrafos da tabela intactos e o teste compara a tabela completa.
- **Irrigação.** As duas páginas da edição seletiva mostraram títulos, lista, ênfases, conteúdo após a quebra, marcador final e o número 2. A grade original de apenas 100 twips por coluna fica ilegível no Writer tanto na entrada como na saída. O teste HTTP confere os 24 valores nas coordenadas originais. Como controle visual adicional, o experimento cria outra entrada, `larga.docx`, com 2.000 twips por coluna antes da formatação. Nessa variante, a segunda página mostrou as seis linhas e as quatro colunas legíveis, entre as observações 8 e 9. A variante não participa das medições.
- **Fontes.** O DOCX contém Georgia no corpo configurado. A inspeção de fontes nas páginas renderizadas identificou Noto Serif e Liberation Serif no ambiente disponível. Paginação e métricas podem variar em outras máquinas.

## Reprodução local

Execute na raiz do projeto em Linux, com Node.js 24, Git e um diretório temporário novo. As dependências usadas pela base estão presentes na instalação atual.

```sh
npm ci
ensaio=$(mktemp -d)
mkdir "$ensaio/base" "$ensaio/paginas"
git archive 4639bd3 | tar -x -C "$ensaio/base"
ln -s "$PWD/node_modules" "$ensaio/base/node_modules"
node examples/experimento.js "$ensaio"
node --test tests/integration/irrigacao.test.js tests/integration/libreoffice.test.js
```

Com LibreOffice e Poppler instalados, para conferir a geração pelo Writer/Web e as páginas, use um perfil temporário e as amostras sintéticas desse diretório.

```sh
mkdir "$ensaio/origem"
soffice "-env:UserInstallation=file://$ensaio/perfil" --headless \
  --convert-to 'docx:Office Open XML Text' --outdir "$ensaio/origem" examples/coleta.html
soffice "-env:UserInstallation=file://$ensaio/perfil" --headless \
  --convert-to pdf --outdir "$ensaio/paginas" "$ensaio"/*.docx
for arquivo in "$ensaio/paginas"/*.pdf
do
  pdffonts "$arquivo"
  pdftoppm -scale-to 1200 -png "$arquivo" "${arquivo%.pdf}"
done
```
