# Amostras sintéticas

Todos os nomes, textos, medições e referências destas amostras são inventados. `npm run examples` regenera os dez arquivos numerados com o Node.js 24 e as dependências do lockfile. O gerador fixa as datas dos metadados e das entradas ZIP das amostras.

| Entrada | Elemento a conferir |
| --- | --- |
| [01-simples.docx](01-simples.docx) | Ordem do texto e acentos |
| [02-academico.docx](02-academico.docx) | Títulos de primeiro e segundo nível |
| [03-imagem.docx](03-imagem.docx) | Imagem incorporada e legenda na mesma ordem |
| [04-tabela.docx](04-tabela.docx) | Tabela nativa com valores nas células originais |
| [05-equacao.docx](05-equacao.docx) | Texto comum e equação nativa |
| [06-citacao.docx](06-citacao.docx) | Parágrafo longo tratado como citação |
| [07-referencias.docx](07-referencias.docx) | Referências fictícias mantidas como texto |
| [08-lista.docx](08-lista.docx) | Texto e numeração automática dos itens |
| [09-secoes.docx](09-secoes.docx) | Texto e limites das duas seções originais |
| [10-tcc-ficticio.docx](10-tcc-ficticio.docx) | Resumo, títulos, subtítulo e conclusão em ordem |

A amostra independente [coleta.docx](coleta.docx) foi exportada pelo LibreOfficeDev Writer/Web a partir de [coleta.html](coleta.html). Inclui imagem local incorporada, link de exemplo, lista, tabela com célula mesclada, estilos de caractere e quebra de página. [Reprodução e medições](../docs/experimento.md)

## Roteiro manual

1. Execute `npm start` e abra a origem local. Selecione `01-simples.docx` por teclado. Repita soltando o arquivo na área de envio.
2. Escolha ABNT, preencha um título de capa fictício, avance e baixe o DOCX. Confira a capa, o texto de corpo, a fonte e a numeração em um editor local.
3. Repita com APA e Personalizado. Troque o arquivo, volte etapas e confirme que os campos de capa permanecem durante a sessão.
4. Use `03-imagem.docx` e `04-tabela.docx` para comparar a estrutura da entrada com a saída personalizada e conferir os avisos antes do envio.
5. Em uma viewport de 320 px, selecione uma cópia com nome longo. Confira foco, quebra do nome e disponibilidade da exportação.

Os casos HTTP de DOCX vazio, entrada inválida e excesso de tamanho, incluindo simultaneidade e recuperação após falhas, são reproduzíveis pela suíte de integração. [Testes](../docs/testing.md)
