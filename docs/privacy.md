# Privacidade

O navegador mantém o arquivo, seu nome e os dados preenchidos na página durante o uso. O armazenamento local guarda tema, densidade, predefinições favoritas, perfis pessoais, escolha padrão e as opções reutilizáveis da última exportação. Os arquivos JSON de perfil contêm o nome do perfil e a configuração reutilizável. Autoria, dados de capa e folha de rosto e texto livre de cabeçalho ou rodapé pertencem à sessão e ao pedido de exportação. O FORMARE envia o DOCX e as opções à mesma origem de loopback para que um processo descartável faça a conversão. [Perfis](perfis.md)

O servidor usa memória durante o pedido, evita logs de conteúdo e envia a resposta de formatação com `Cache-Control: no-store`. O aplicativo não usa conversores externos, serviços de IA nem telemetria. Fontes, ícones, script e CSS são servidos localmente. Os testes de integração monitoram conexões e verificam temporários, falhas e encerramento do processo filho.

O DOCX exportado permanece na pasta escolhida para downloads, sob controle de quem usa o navegador. Fechar ou recarregar a página encerra a sessão de seleção da interface. O isolamento assume um computador individual confiável. [Operação e fronteira de segurança](CONTEXT.md#operação-individual) · [Segurança](../SECURITY.md)
