# Sistema visual do FORMARE

O tema inicial usa superfícies grafite, texto branco e cinza e vermelho para marca, seleção, ações principais e mensagens importantes. O tema claro usa superfícies neutras e vermelho escuro para essas funções. A opção Sistema segue o tema do dispositivo. Tema e densidade são preferências locais da interface. A aparência do aplicativo é independente da formatação do DOCX.

## Cores

As variáveis do CSS fonte organizam os papéis da paleta. O CSS distribuído é compilado com o Tailwind instalado no projeto.

| Variável | Tema escuro | Uso |
| --- | --- | --- |
| `--bg` | `#090909` | Fundo da aplicação |
| `--header` | `#0D0D0D` | Cabeçalho |
| `--panel` | `#151515` | Painéis |
| `--hover` | `#1C1C1C` | Passagem do ponteiro em superfícies |
| `--raised` | `#222222` | Superfície elevada |
| `--border` | `#292929` | Separadores sutis |
| `--strong-border` | `#3A3A3A` | Contornos enfatizados |
| `--brand` | `#E52332` | Cor da marca |
| `--accent` | `#FF404F` | Indicadores de destaque |
| `--link` | `#FF626E` | Links e texto de destaque |
| `--pressed` | `#B91624` | Vermelho escuro para estados de ação |
| `--selected` | `#240F12` | Fundo do perfil selecionado |
| `--text` | `#F5F5F5` | Texto principal |
| `--muted` | `#A1A1A1` | Texto secundário |

A meta WCAG AA é de 4,5:1 para texto comum e 3:1 para texto grande e partes visuais necessárias para identificar controles e seus estados. Sobre `#151515`, o texto principal tem contraste de 16,75:1, o secundário de 7,07:1 e o link de 6,28:1. Texto branco sobre `#B91624` tem contraste de 6,56:1. Ao combinar texto branco com vermelho, confirme o contraste também nos estados de interação. Quando o contorno identifica um controle, avalie sua cor contra a superfície adjacente. Use texto ou ícone junto à cor para indicar estados.

## Tipografia local

Use Geist em títulos, Inter em rótulos e textos corridos e JetBrains Mono em valores, tamanhos de arquivo e outras medidas. Os arquivos WOFF2 variáveis e as licenças fornecidas nas distribuições estão em [public/assets/fonts](../public/assets/fonts/). Inter e JetBrains Mono usam os subconjuntos latinos, que cobrem os diacríticos do português brasileiro. Mantenha alternativas do sistema nas pilhas de fontes e use `font-display: swap`.

| Família | Pesos | Distribuição | Licença |
| --- | --- | --- | --- |
| [Geist](../public/assets/fonts/geist.woff2) | 100–900 | [geist 1.10.0](https://www.npmjs.com/package/geist/v/1.10.0) | [SIL OFL 1.1](../public/assets/fonts/geist-OFL.txt) |
| [Inter](../public/assets/fonts/inter.woff2) | 100–900 | [@fontsource-variable/inter 5.3.2](https://www.npmjs.com/package/@fontsource-variable/inter/v/5.3.2) | [SIL OFL 1.1](../public/assets/fonts/inter-OFL.txt) |
| [JetBrains Mono](../public/assets/fonts/jetbrains-mono.woff2) | 100–800 | [@fontsource-variable/jetbrains-mono 5.3.1](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono/v/5.3.1) | [SIL OFL 1.1](../public/assets/fonts/jetbrains-mono-OFL.txt) |

## Composição e interação

- Use espaçamentos em múltiplos de 4 px, bordas de 1 px e raios de 8 px nos campos, 10 px nos cartões e 12 px nos painéis. Reserve o formato de pílula para a navegação.
- Mantenha o cabeçalho entre 64 e 72 px e a área central entre 1.160 e 1.280 px quando houver largura disponível. Em telas estreitas, a grade se torna uma coluna, a etapa atual informa a posição no fluxo e nomes de arquivo longos quebram dentro do cartão.
- A seleção de perfil é exclusiva. O cartão selecionado recebe fundo vinho, faixa vermelha de 4 px e confirmação visual. O foco de teclado tem um contorno próprio, inclusive sobre o cartão selecionado.
- Use ícones SVG locais com traços consistentes. Confirme o sucesso em cores neutras e texto. Sinalize avisos com triângulo e texto. Em erros, combine ícone, vermelho e uma orientação para corrigir ou tentar novamente.
- Mostre somente etapas e destinos disponíveis. A barra de ações resume o próximo envio e deve deixar campos, mensagens e foco visíveis.
- Use transições de 120 a 200 ms para realces sutis e respeite a preferência de movimento reduzido.
