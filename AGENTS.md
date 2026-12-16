# Fluxo de trabalho do repositório

Para cada tarefa que altere o repositório, siga este fluxo.

1. Confira o estado do Git e preserve as alterações locais. Atualize a referência de `origin/main` e crie uma branch separada para a tarefa.
2. Valide as mudanças com Node.js 24. Execute `npm ci`, `npm run lint` e `npm test`.
3. Faça commit seguindo Conventional Commits, envie a branch ao GitHub e abra um Pull Request (PR) para `main`.
4. Confira no GitHub as regras vigentes da `main` e as verificações obrigatórias do commit mais recente do PR, incluindo `formatador-docx`.
   - Se todas as verificações obrigatórias passaram e os demais requisitos foram atendidos, faça **Squash Merge** diretamente pelo PR. Confirme que o commit a integrar é o mesmo que foi verificado.
   - Se houver requisitos pendentes, habilite **Auto-merge** com **Squash Merge** no PR. Acompanhe a CI, corrija eventuais falhas na mesma branch e verifique novamente após cada push.
   - Se o Auto-merge estiver indisponível, aguarde o cumprimento dos requisitos e faça **Squash Merge** pelo PR. Se houver um bloqueio que exija intervenção, deixe o PR aberto e informe a pendência.
5. Confirme o estado final no GitHub e informe o link do PR, o resultado das verificações e a situação do merge.

**Nunca contorne as proteções da `main`.** Não faça push direto para `main`, não use force push, não altere regras para liberar o merge e não use privilégios administrativos para ignorar requisitos. Se o GitHub não confirmar que `formatador-docx` é obrigatório, interrompa a integração e informe a divergência.

## Continuidade entre sessões

O repositório é a referência de continuidade para o Codex e para o projeto FREELA no ChatGPT, quando a sessão tiver acesso autorizado pelo GitHub.

### Ao iniciar

1. Leia este arquivo e [o contexto principal](docs/CONTEXT.md).
2. Consulte o [roadmap](ROADMAP.md), as [tarefas](docs/TODO.md), as [decisões](docs/DECISIONS.md), os [registros recentes](docs/SESSION_LOG.md) e os [problemas conhecidos](docs/KNOWN_ISSUES.md) relacionados à tarefa.
3. Confira o Git, o código e o estado dos PRs relevantes. Identifique mudanças locais e trabalhos parciais antes de planejar. Reaproveite correções e implementações existentes.

### Durante o trabalho

- Respeite as decisões vigentes e preserve as funcionalidades existentes. Mantenha o processamento local, determinístico, sem inteligência artificial nem APIs externas para documentos e compatível com Node.js 24.
- Quando houver divergência entre documentação e código, registre o que foi verificado e a revisão consultada. Identifique conflitos de instruções e siga as restrições explícitas da tarefa.
- Registre decisões arquiteturais relevantes, com referências e estado. Identifique separadamente sugestões, hipóteses e fatos confirmados.
- Registre somente informações técnicas adequadas a um repositório público. Exclua segredos, dados pessoais, conteúdo de documentos, conversas privadas e instruções internas de sistemas de IA.

### Ao concluir

- Em tarefas que alterem o repositório, atualize [o contexto](docs/CONTEXT.md) e acrescente uma entrada ao [histórico de sessões](docs/SESSION_LOG.md) no mesmo PR. Registre os testes, resultados, limitações, pendências e próximos passos.
- Atualize as [tarefas](docs/TODO.md) e os [problemas conhecidos](docs/KNOWN_ISSUES.md) conforme os achados, o [roadmap](ROADMAP.md) quando houver progresso e o [changelog](CHANGELOG.md) quando houver mudanças relevantes. Registre novas decisões em [decisões técnicas](docs/DECISIONS.md) e mantenha o histórico das anteriores.
- Em auditorias, análises e tarefas explicitamente de leitura, entregue o registro de continuidade na resposta, sem editar arquivos.
