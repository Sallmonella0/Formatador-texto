# Privacidade

O navegador mantém o arquivo e os campos de capa na página durante o uso. As preferências de apresentação e favoritos da interface são dados locais do navegador. O FORMARE envia o DOCX e as opções à mesma origem, em `127.0.0.1`, para que um processo descartável faça a conversão.

O servidor usa memória durante o pedido, evita logs de conteúdo e envia a resposta de formatação com `Cache-Control: no-store`. O aplicativo não usa conversores externos, serviços de IA nem telemetria. Fontes, ícones, script e CSS são servidos localmente. Os testes de integração monitoram conexões e verificam temporários, falhas e encerramento do processo filho.

O DOCX exportado permanece na pasta escolhida para downloads, sob controle de quem usa o navegador. Fechar ou recarregar a página encerra a sessão de seleção da interface. O isolamento assume um computador individual confiável. [Operação e fronteira de segurança](CONTEXT.md#operação-individual) · [Segurança](../SECURITY.md)
