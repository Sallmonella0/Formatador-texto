# API HTTP local

O endereço padrão é `http://127.0.0.1:3001`. O servidor aceita `Host` de loopback na porta efetiva. Se o cliente envia `Origin`, ela deve corresponder à origem local.

## `GET /configuracao`

Retorna JSON com o limite efetivo de upload em bytes. O padrão é `{"limiteUpload":20971520}`. A resposta tem `Cache-Control: no-store`.

## `POST /formatar`

Envie `multipart/form-data` com `file` contendo um DOCX e `options`, um campo opcional com um objeto JSON.

| Campo | Tipo | Padrão |
| --- | --- | --- |
| `style` | `"abnt"`, `"apa"` ou `"custom"` | `"abnt"` |
| `title` | String de título da capa | Vazia |
| `author` | String de autoria | Vazia |
| `institution` | String de instituição | Vazia |

```sh
curl --fail-with-body -F 'file=@examples/01-simples.docx' \
  -F 'options={"style":"abnt","title":"Exemplo fictício"}' \
  -o formatado.docx http://127.0.0.1:3001/formatar
```

O sucesso retorna 200, `Cache-Control: no-store` e o DOCX como anexo `formatado.docx`. O erro retorna JSON com `error`. Uma transferência interrompida após o início do download pode fechar a conexão.

| HTTP | Significado |
| --- | --- |
| 400 | Multipart, opções ou documento inválidos, ilegíveis ou sem texto |
| 403 | Origem recusada |
| 408 | Prazo de envio excedido |
| 413 | Orçamento excedido |
| 500 | Falha interna ou de geração |
| 503 | Já existe uma formatação em andamento |
| 504 | Prazo de processamento excedido |

[Limites e comportamento de execução](CONTEXT.md#operação-individual)
