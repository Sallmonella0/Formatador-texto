# FORMARE

O FORMARE aplica formatação a arquivos DOCX e entrega um novo documento a partir do texto extraído. O processamento usa regras no servidor local e funciona sem internet após a instalação.

## Instalar e usar

1. Instale o [Node.js 24](https://nodejs.org/) e execute `npm ci` na raiz do projeto.
2. Execute `npm start` e abra [127.0.0.1:3001](http://127.0.0.1:3001/).
3. Selecione ou solte um DOCX de até **20 MiB**. Para experimentar, use um dos [documentos fictícios](examples/).
4. Escolha uma predefinição. Ajuste os campos opcionais de capa, revise e exporte o DOCX. O botão **Voltar** conserva o arquivo e os campos enquanto a página estiver aberta.

| Perfil | Fonte do corpo | Entrelinha | Margens |
| --- | --- | --- | --- |
| ABNT | Times New Roman 12 pt | 1,5 | 3 cm superior e esquerda, 2 cm inferior e direita |
| APA | Arial 11 pt | Dupla | 2,54 cm em todos os lados |
| Personalizado | Calibri 13 pt | Dupla | 2,54 cm em todos os lados |

ABNT e APA são predefinições parciais. Personalizado aplica os valores fixos da predefinição existente. A reconstrução pode perder imagens, tabelas, listas, estilos e quebras do original. Guarde uma cópia e revise o resultado no editor de destino. [Limitações](docs/limitations.md)

## Interface

| Desktop | Celular |
| --- | --- |
| ![Etapa Formatação em desktop](docs/capturas/desktop.png) | ![Etapa Formatação em celular](docs/capturas/mobile.png) |

As capturas usam um arquivo fictício. A aparência pode seguir o sistema ou ser ajustada para tema escuro ou claro e densidade compacta. Apenas preferências da interface são salvas no navegador. A aplicação escuta em loopback e não retém o documento. O DOCX baixado fica no local de download do navegador. [Privacidade](docs/privacy.md)

## Desenvolvimento

```sh
npm run dev
npm run build
npm run lint
npm test
npx playwright install
npm run test:e2e
```

Use `npm run build` após editar o CSS fonte. Consulte os [testes](docs/testing.md), a [arquitetura](docs/architecture.md), o [contrato HTTP](docs/api.md) e as [instruções de contribuição](CONTRIBUTING.md). A porta local pode ser configurada em `.env`, conforme [.env.example](.env.example). Os limites de processamento ficam em [limites.js](limites.js).
