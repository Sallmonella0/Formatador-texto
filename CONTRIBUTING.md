# Contribuir com o FORMARE

Use Node.js 24 e uma branch baseada em `origin/main`. Preserve o processamento determinístico local e use exclusivamente amostras fictícias. Consulte o [fluxo de integração](AGENTS.md) e o [contexto do projeto](docs/CONTEXT.md).

Execute `npm ci`, `npm run lint`, `npm test` e `npm run build`. Inclua o CSS gerado quando alterar os estilos. Para mudanças na interface, execute a suíte de navegador e veja as instruções de capturas. [Testes](docs/testing.md)

Abra um PR para `main` com commits convencionais, descrição da mudança, evidências e limitações. Atualize a documentação de continuidade no mesmo PR e aguarde o check obrigatório `formatador-docx`. [AGENTS.md](AGENTS.md)
