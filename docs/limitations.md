# Limitações

- O resultado é reconstruído a partir do texto. Imagens, estruturas de tabela, listas automáticas, ênfase de trechos, estilos locais, equações, links, seções, cabeçalhos e rodapés originais, notas vinculadas e quebras explícitas de página podem mudar ou se perder. Guarde o original e confira a saída em seu editor. [KI-003](KNOWN_ISSUES.md#ki-003--perda-de-estrutura-do-docx)
- ABNT e APA aplicam um subconjunto de propriedades. Na interface, capa e folha de rosto são opcionais e folhas sem conteúdo são omitidas. Clientes legados podem receber a capa histórica vazia. [API](api.md)
- A classificação prioriza estilos reconhecidos e usa heurísticas de texto onde não há correspondência. Numeração escrita no texto pode ser interpretada como título. O empacotamento do DOCX de saída pode variar em horários de geração e metadados do ZIP. [Equivalência](DECISIONS.md#adr-0011--comparar-o-conteúdo-do-pacote-docx-entre-exportações)
- A amostra tipográfica mostra texto fictício com o estilo selecionado. A paginação é calculada pelo editor de destino. [Guia de perfis](perfis.md)
- O editor de destino pode substituir fontes de documento que não estejam instaladas.
- O modelo de execução é individual e a amostragem de RSS não equivale a um teto rígido de memória total.

[Problemas conhecidos](KNOWN_ISSUES.md) · [Perfis e roteiro](../examples/)
