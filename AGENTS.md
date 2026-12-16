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
