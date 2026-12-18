# Perfis de formatação

Em **Formatação**, selecione uma das seis predefinições. ABNT e APA aplicam critérios parciais. As predefinições podem ser usadas como origem de cópias. [Valores iniciais](../README.md#instalar-e-usar)

## Personalizar e reutilizar

Em **Documento**, use **Gerenciar perfis** para abrir um perfil salvo antes de escolher um DOCX. Para exportar, selecione um arquivo em **Documento** ou em **Configurações**.

1. Selecione ABNT, clique em **Duplicar perfil** e use o nome **Relatório de campo**.
2. Passe a **Configurações**, escolha **Completo** para aplicar também os valores da base e abra **Personalizar perfil** e mantenha **Corpo** como estilo de texto.
3. Em **Tipografia**, escolha Georgia a 11 pt. Em **Parágrafos**, ajuste entrelinhas para 1,5 e primeira linha para 1,25 cm.
4. Em **Página e numeração**, use margem esquerda de 3,5 cm. Em **Capa e folha de rosto**, desligue os dois elementos.
5. Salve o perfil para reutilizar essas escolhas ou aplique os ajustes apenas à exportação atual.

As seções do editor exibem os valores atuais e permitem restaurar os campos daquela seção à predefinição base. A amostra tipográfica usa texto fictício e mostra a aparência aproximada do estilo selecionado na tela. A paginação é feita pelo editor de destino, que pode substituir uma fonte ausente.

Em **Formatação**, a estrela alterna o favorito. **Definir como padrão** escolhe o perfil inicial da próxima sessão. **Usar última configuração** recupera as opções reutilizáveis da última exportação concluída. **Mais opções de perfil** reúne renomear, restaurar, excluir, importar e exportar. Restaurar um perfil local volta à sua base e mantém seu nome. Ao excluir o perfil padrão, ABNT volta a ser o padrão. Nomes têm até 80 unidades UTF-16 e são comparados sem distinção de caixa ou acentos.

Perfis locais, favoritos, padrão e última configuração ficam no navegador. Tema e densidade são mantidos na migração de preferências. Quando o armazenamento não estiver disponível, as alterações ficam na sessão aberta. O DOCX, seu nome, a autoria, os dados da capa e o texto de cabeçalho e rodapé são mantidos na sessão da exportação. [Privacidade](privacy.md)

## Arquivo JSON do perfil

Exporte um perfil para transportá-lo entre instalações. O arquivo usa UTF-8, tem limite de 64 KiB e contém as quatro chaves a seguir.

```json
{
  "esquema": "formare-perfil",
  "versao": 1,
  "nome": "Relatório de campo",
  "configuracao": {
    "versao": 1,
    "base": "abnt",
    "estilos": {
      "corpo": {
        "fonte": "Georgia",
        "tamanho": 11,
        "entrelinhas": 1.5,
        "primeiraLinha": 1.25
      }
    },
    "pagina": { "margens": { "esquerda": 3.5 } },
    "capa": false,
    "folhaRosto": false
  }
}
```

O exportador grava os valores resolvidos. A importação também aceita substituições parciais, como no exemplo. Um nome em uso recebe o sufixo `(importado)` ou uma variante numerada. O perfil importado só entra na lista quando o esquema, o nome e a configuração são válidos. [Contrato HTTP](api.md)

## Referência da configuração

### Estilos de texto

Use as chaves `corpo`, `titulo`, `subtitulo`, `nivel1` a `nivel5`, `citacao`, `referencias`, `legendas` e `notas` em `estilos`. As categorias são independentes. As folhas e faixas geradas usam a tipografia da predefinição base. Identificadores e nomes reconhecidos do Word têm precedência sobre heurísticas de texto. Por exemplo, `Heading3` permanece nível 3 e `Normal` permanece corpo. Referências, legendas e notas são identificadas em parágrafos com estilos reconhecíveis, como `Bibliography`, `Caption` e `FootnoteText`. Referências vinculadas de rodapé e de fim de documento dependem da preservação estrutural. [Analisador e estilos reconhecidos](../analisarDocx.js) · [Limitações](limitations.md)

| Campos | Valores |
| --- | --- |
| `fonte` | Arial, Times New Roman, Calibri, Cambria, Georgia, Verdana, Tahoma, Garamond ou Courier New |
| `tamanho`, `cor` | 6–72 pt em passos de 0,5. Cor em seis dígitos hexadecimais, como `31465A` |
| `negrito`, `italico`, `sublinhado`, `tachado` | Booleanos |
| `capitalizacao` | `original`, `maiusculas` ou `versalete`. A aparência do texto é definida pelo estilo |
| `alinhamento` | `esquerda`, `centro`, `direita` ou `justificado` |
| `recuoEsquerdo`, `recuoDireito` | 0–15 cm em passos de 0,01 |
| `primeiraLinha`, `recuoFrances` | 0–10 cm em passos de 0,01. Use apenas um recuo diferente de zero |
| `antes`, `depois` | 0–144 pt em passos de 0,5 |
| `entrelinhas` | Fator de 0,5 a 4 em passos de 0,05 |
| `orfasViuvas`, `manterProximo`, `quebraAntes` | Booleanos |

### Página e elementos iniciais

| Campos em `pagina` | Valores |
| --- | --- |
| `formato` | `a4` (21 × 29,7 cm), `a3` (29,7 × 42 cm), `carta` (21,59 × 27,94 cm), `oficio` (21,59 × 33,02 cm) ou `personalizado` |
| `largura`, `altura` | Dimensões do papel em retrato. No personalizado, cada dimensão pode ter de 7 a 55 cm, em passos de 0,01, com largura menor ou igual à altura |
| `orientacao` | `retrato` ou `paisagem`. Paisagem gira as duas dimensões físicas |
| `espelhadas`, `margens` | Booleano e objeto com `superior`, `direita`, `inferior` e `esquerda`, cada uma de 0 a 15 cm em passos de 0,01 |
| `cabecalho`, `rodape` | Objetos com `ativo` (booleano), `alinhamento` (`esquerda`, `centro` ou `direita`) e `distancia` (0–10 cm da borda em passos de 0,01) |
| `numeracao` | Objeto com `ativa` (booleano), `posicao` (`cabecalho` ou `rodape`), `alinhamento` (`esquerda`, `centro` ou `direita`), `inicio` (inteiro de 0 a 9999) e `primeiraPagina` (booleano) |

As margens precisam deixar ao menos 2 cm úteis de largura e altura. Cada estilo deve deixar ao menos 1 cm útil de largura após os seus recuos. As distâncias das faixas precisam deixar ao menos 2 cm entre si. O número é um campo PAGE do Word. Quando oculto na primeira página, a contagem prossegue na página seguinte.

`capa` e `folhaRosto` são booleanos na raiz da configuração que solicitam a geração de folhas com os dados preenchidos. Se o arquivo já tiver uma folha do tipo solicitado, escolha na revisão se deseja acrescentar outra. Quando as duas são geradas, a folha de rosto concentra os dados complementares do trabalho. Dados compartilhados, como título e autoria, aparecem nas duas. [Dados do documento](api.md#configuração-versionada) · [Revisão de regiões](preservacao.md#revisar-regiões-e-seções)
