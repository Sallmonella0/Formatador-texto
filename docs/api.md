# API HTTP local

O endereço padrão é `http://127.0.0.1:3001`. O servidor aceita `Host` de loopback na porta efetiva. Se o cliente envia `Origin`, ela deve corresponder à origem local.

## `GET /configuracao`

Retorna JSON com o limite efetivo de upload em bytes. O padrão é `{"limiteUpload":20971520}`. A resposta tem `Cache-Control: no-store`.

## `POST /formatar`

Envie `multipart/form-data` com `file` contendo um DOCX e `options`, um campo opcional com um objeto JSON de até 64 KiB em UTF-8. A interface envia somente a configuração ativa e os dados do documento em edição. [Limites do servidor](CONTEXT.md#operação-individual)

| Campo de `options` | Tipo | Padrão |
| --- | --- | --- |
| `style` | `"abnt"`, `"apa"` ou `"custom"` | `"abnt"` |
| `title` | String de título da capa | Vazia |
| `author` | String de autoria | Vazia |
| `institution` | String de instituição | Vazia |
| `config` | Objeto de configuração da versão 1 | Ausente, ativa o fluxo legado |
| `dados` | Objeto de dados individuais para exportação, requer `config` | Vazio |

Clientes legados podem omitir `options` ou continuar enviando os quatro campos anteriores. Em documentos sem capa detectada, o fluxo legado cria sua seção inicial histórica, inclusive com os campos vazios, e começa a numeração do corpo em 2. Em pedidos legados, APA e Personalizado conservam o autor no cabeçalho. [Testes de compatibilidade](../tests/unit/estilos-v12.test.js)

```sh
curl --fail-with-body -F 'file=@examples/01-simples.docx' \
  -F 'options={"style":"abnt","title":"Exemplo fictício"}' \
  -o formatado.docx http://127.0.0.1:3001/formatar
```

### Configuração versionada

`config.versao` deve ser `1`. `config.base` seleciona `abnt`, `apa`, `tecnico`, `profissional`, `escolar` ou `custom`, com ABNT como padrão. `estilos`, `pagina`, `capa` e `folhaRosto` podem substituir campos da predefinição. Campos omitidos são herdados, e valores explícitos como zero e falso são aplicados. A configuração passa por validação de chaves, tipos, intervalos, enumerações, dimensões, margens e recuos. [Campos e unidades](perfis.md#referência-da-configuração)

`dados` aceita `titulo`, `subtitulo`, `autores`, `instituicao`, `curso`, `disciplina`, `professor`, `orientacao`, `coorientacao`, `cidade`, `ano`, `natureza`, `tipo`, `cabecalho` e `rodape`. Cada campo é uma string de até 240 unidades UTF-16. Os campos `titulo`, `autores` e `instituicao` substituem `title`, `author` e `institution` quando presentes. O arquivo e os dados individuais são usados na exportação da sessão.

```sh
curl --fail-with-body -F 'file=@examples/01-simples.docx' \
  -F 'options={"config":{"versao":1,"base":"abnt","estilos":{"corpo":{"fonte":"Georgia","tamanho":11,"entrelinhas":1.5,"primeiraLinha":1.25}},"pagina":{"margens":{"esquerda":3.5}},"capa":false,"folhaRosto":false}}' \
  -o relatorio-de-campo.docx http://127.0.0.1:3001/formatar
```

No fluxo versionado, capa e folha de rosto são independentes. Uma folha ativada sem conteúdo é omitida. Quando o diagnóstico detecta uma folha do mesmo tipo, gerar uma folha adicional requer escolha em `protecao`. As opções de numeração definem o início e a visibilidade na primeira página do documento completo. Uma primeira página sem número ainda conta na sequência.

### Respostas

O sucesso retorna HTTP 200, `Cache-Control: no-store` e o DOCX como anexo `formatado.docx`. Os erros retornam JSON com `error` em português. Uma transferência interrompida após o início do download pode fechar a conexão.

| HTTP | Significado |
| --- | --- |
| 400 | Multipart, opções ou documento inválidos, ilegíveis ou sem texto |
| 403 | Origem recusada |
| 408 | Prazo de envio excedido |
| 413 | Orçamento excedido |
| 500 | Falha interna ou de geração |
| 503 | Já existe uma formatação em andamento |
| 504 | Prazo de processamento excedido |

## Diagnóstico, modos e revisão

`POST /analisar` recebe o mesmo multipart de `POST /formatar`. O sucesso retorna o diagnóstico em JSON. Envie o mesmo arquivo novamente ao exportar. As duas rotas compartilham uma vaga, isolamento, orçamentos e `no-store`. A saída ainda passa pela validação dos limites de processamento e download.

| Campo | Conteúdo |
| --- | --- |
| `avisos` | Textos sobre compatibilidade, geometria e elementos protegidos. |
| `ambiguidades` | Até 100 objetos com `id` e `texto` de até 160 unidades UTF-16. O índice começa em zero na ordem XML dos parágrafos do documento principal. |
| `regioes` | Regiões iniciais com `id`, `tipo` (`capa`, `folhaRosto` ou `preTextual`), `ambigua` e `geometriaCompartilhada`. |
| `secoes` | Seções físicas com `id`, `numero` em ordem de leitura a partir de 1 e `orientacao` (`portrait` ou `landscape`). |
| `revisaoDocumento` | Token de revisão vinculado ao arquivo. Trate-o como opaco e mantenha-o apenas durante a revisão do documento. |

Com `config`, as duas rotas aceitam `modo` igual a `conservador`, `academico` ou `completo`. O padrão da API é `completo` para chamadas anteriores. A interface seleciona `conservador`. Nesse modo envie apenas os ajustes explícitos, inclusive zero e falso. Um objeto resolvido inteiro declara todas as suas chaves como escolhas. O campo opcional `revisao` associa até 100 índices ambíguos a `original`, `corpo`, `nivel1`, `nivel2` ou `nivel3`. A exportação rejeita índices fora do diagnóstico com HTTP 400.

```json
{"modo":"conservador","config":{"versao":1,"estilos":{"corpo":{"fonte":"Georgia"}}},"revisao":{"0":"original","1":"nivel2"}}
```

Com as opções de proteção, envie `options.revisaoDocumento` recebido na análise e as escolhas em `options.protecao`. Use os IDs devolvidos pelo diagnóstico do mesmo arquivo.

| Campo de `protecao` | Valores | Padrão |
| --- | --- | --- |
| `regioes` | Mapa de IDs de região para `original` ou `formatar` | `original` em todas as regiões detectadas |
| `secoes` | Lista de IDs das seções físicas a preservar | Lista vazia |
| `novaCapa` | `manter` ou `adicionar` | `manter` quando existe uma capa detectada |
| `novaFolhaRosto` | `manter` ou `adicionar` | `manter` quando existe uma folha de rosto detectada |

A seção selecionada e a proteção de campos automáticos têm prioridade sobre `formatar` em uma região. Escolher `adicionar` autoriza a geração solicitada em `config`, com o conteúdo de `dados`. A exportação valida o token recebido e recusa IDs inválidos ou escolhas de outro arquivo com HTTP 400. As chamadas da 1.3.0 sem os campos novos continuam aceitas e usam as proteções padrão. [Precedência e evidências](preservacao.md)
