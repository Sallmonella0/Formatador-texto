# Limitações

- Guarde o original. A validação abrange pacotes OPC com documento principal em `word/document.xml`, WordprocessingML transicional e XML UTF-8. Ela verifica integridade, tipos e relações, sem certificar toda a especificação nem substituir uma verificação antivírus. Arquivos criptografados, assinados, macros, objetos ativos incompatíveis, DTD e dependências externas ativas são recusados. Links HTTP(S), mailto e tel são mantidos sem acesso.
- Tabelas preservam a formatação interna e as larguras originais, inclusive colunas estreitas demais. Estilos de caractere, links, conteúdo em revisões, controles e caixas de texto podem conservar a tipografia original. O aplicativo não recalcula campos, gráficos ou sumários. A revisão manual cobre até 100 linhas ambíguas sem estilo em caixa alta. [Matriz e escopo](preservacao.md)
- O texto novo de uma faixa é acrescentado ao existente. Um campo PAGE original tem prioridade sobre a posição e a visibilidade solicitadas nas seções originais. As orientações mistas são preservadas salvo escolha explícita de orientação. A segunda passagem reconhece folhas iniciais pelo marcador `_FormareInicio` e as conserva. Para substituir essas folhas ou a numeração preexistente, parta do original. O editor pode alterar o resultado se remover marcadores.
- A abertura foi verificada no LibreOfficeDev, sem ensaio em Microsoft Word. A identidade dos bytes das partes intactas não garante identidade visual em todos os editores. [Experimento](experimento.md)
- ABNT e APA aplicam um subconjunto de propriedades. Na interface, capa e folha de rosto são opcionais e folhas sem conteúdo são omitidas. Clientes legados podem receber a capa histórica vazia. [API](api.md)
- A classificação prioriza estilos reconhecidos e usa heurísticas de texto onde não há correspondência. Numeração escrita no texto pode ser interpretada como título. O empacotamento do DOCX de saída pode variar em horários de geração e metadados do ZIP. [Equivalência](DECISIONS.md#adr-0011--comparar-o-conteúdo-do-pacote-docx-entre-exportações)
- A amostra tipográfica mostra texto fictício com o estilo selecionado. A paginação é calculada pelo editor de destino. [Guia de perfis](perfis.md)
- O editor de destino pode substituir fontes de documento que não estejam instaladas.
- O modelo de execução é individual e a amostragem de RSS não equivale a um teto rígido de memória total.

[Problemas conhecidos](KNOWN_ISSUES.md) · [Perfis e roteiro](../examples/)
