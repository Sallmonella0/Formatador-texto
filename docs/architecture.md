# Arquitetura

```mermaid
flowchart LR
    B["Navegador · interface FORMARE"] -->|"DOCX e opções · mesma origem"| H["Express · loopback"]
    H --> U["Multipart e validação"]
    U --> I["Processo descartável"]
    I --> Z["Validação do pacote"]
    Z --> A["Extração e classificação"]
    A --> G["Reconstrução DOCX"]
    G --> H
    H -->|"DOCX · Cache-Control no-store"| B
```

- `index.html` oferece os controles do fluxo, `script.js` guarda a seleção e as opções ativas e `styles/formare.css` concentra os estilos compilados localmente para `public/styles.css`. `public/perfis-locais.js` gerencia perfis no navegador e separa as opções reutilizáveis dos dados de sessão.
- `server.js` serve a página e os recursos, aplica as regras de origem, publica o limite efetivo e registra a rota. `http/formatar.js` controla a vaga durante upload, conversão e download. `http/respostas.js` padroniza erros públicos.
- `upload.js` verifica o multipart. `http/opcoes.js` valida os campos HTTP e `public/configuracao.js` resolve as substituições sobre a predefinição base compartilhada com o navegador. `limites.js` concentra os orçamentos. `isolamento.js` acompanha o processo de conversão e interrompe o filho quando o cliente desconecta ou o pedido excede os orçamentos observados.
- `pacote.js` verifica o pacote em sequência, incluindo tamanho e integridade, antes de entregá-lo ao analisador. `analisarDocx.js` extrai e classifica parágrafos. `unidades.js` converte valores para OOXML. `formatDocx.js` gera estilos e corpo, `secoesDocx.js` monta a configuração das seções e `trabalho.js` coordena a conversão e verifica o tamanho da saída.

O documento percorre o navegador, o servidor local e um processo filho. As interações com o servidor usam HTTP local. As decisões de execução e isolamento antecedem a reorganização da rota. [Decisões](DECISIONS.md) · [API](api.md)
