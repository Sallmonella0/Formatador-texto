# FORMARE 1.3.1

O FORMARE aplica formatação a arquivos DOCX e edita uma cópia do pacote original. O processamento usa regras no servidor local e funciona sem internet após a instalação.

## Instalar e usar

1. Instale o Node.js 24 e execute `npm ci` na raiz do projeto. [Node.js](https://nodejs.org/)
2. Execute `npm start` e abra [127.0.0.1:3001](http://127.0.0.1:3001/).
3. Em **Documento**, selecione ou solte um DOCX de até **20 MiB**. [Documentos fictícios](examples/)
4. Em **Formatação**, escolha uma predefinição ou duplique uma para guardar ajustes em um perfil local.
5. Em **Configurações**, escolha o modo e abra **Personalizar perfil** para ajustar os estilos, a página, a numeração e os elementos iniciais. Preencha os dados do documento conforme as opções ativadas.
6. Clique em **Revisar DOCX**. Em **Exportação**, confira os avisos, as regiões iniciais detectadas, as seções físicas e as classificações antes de baixar a cópia. **Voltar** mantém o arquivo e os dados enquanto a página estiver aberta. [Revisão](docs/preservacao.md#revisar-regiões-e-seções)

| Predefinição | Fonte do corpo | Entrelinhas | Margens |
| --- | --- | --- | --- |
| ABNT | Times New Roman 12 pt | 1,5 | 3 cm superior e esquerda, 2 cm inferior e direita |
| APA | Arial 11 pt | 2 | 2,54 cm em todos os lados |
| Relatório técnico | Cambria 11 pt | 1,25 | 2,54 cm em todos os lados |
| Documento profissional | Calibri 11 pt | 1,15 | 2,54 cm em todos os lados |
| Escolar | Arial 12 pt | 1,5 | 2,54 cm em todos os lados |
| Personalizado | Calibri 13 pt | 2 | 2,54 cm em todos os lados |

ABNT e APA aplicam um conjunto parcial de propriedades. O modo **Conservador** aplica os ajustes personalizados. Para aplicar o perfil inteiro às categorias compatíveis, use **Completo**. O modo **Acadêmico** prioriza estilos reconhecidos. A cópia conserva metadados que podem identificar autores. [Modos, capturas e matriz de preservação](docs/preservacao.md) Guarde uma cópia do arquivo original e revise o DOCX no editor de destino. [Limitações](docs/limitations.md)

## Interface

| Desktop | Celular |
| --- | --- |
| ![Editor de perfil aberto em desktop](docs/capturas/editor-desktop.png) | ![Editor de perfil aberto em celular](docs/capturas/editor-mobile.png) |

As capturas usam dados fictícios. A interface dispõe de temas escuro, claro e do sistema, com densidade compacta opcional. Preferências visuais e perfis reutilizáveis ficam no navegador. O documento, o nome de arquivo e os dados preenchidos para a exportação ficam na sessão aberta. O DOCX baixado fica no destino escolhido no navegador. [Privacidade](docs/privacy.md)

## Desenvolvimento

```sh
npm ci
npm run lint
npm test
npm run test:coverage
npm run build
npx playwright install
npm run test:e2e
```

`npm run build` regenera o CSS a partir da fonte. Configure a porta local em `.env` e consulte os limites em `limites.js`. [Testes](docs/testing.md) · [Arquitetura](docs/architecture.md) · [Contrato HTTP](docs/api.md) · [Contribuição](CONTRIBUTING.md) · [Configuração de exemplo](.env.example) · [Limites](limites.js)
