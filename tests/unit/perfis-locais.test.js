const test = require("node:test");
const assert = require("node:assert/strict");
const { criarRepositorio, LIMITE_BYTES_PERFIL, LIMITE_NOME_PERFIL } = require("../../public/perfis-locais");

const chave = "formare.perfis.v1";
const abnt = { versao: 1, base: "abnt" };
const apa = { versao: 1, base: "apa" };

function armazenamento(dados = {}) {
    const valores = new Map(Object.entries(dados));
    return {
        getItem: chave => valores.get(chave) ?? null,
        setItem: (chave, valor) => valores.set(chave, valor),
    };
}

test("migra os favoritos da interface anterior e preserva tema e densidade", () => {
    const legado = JSON.stringify({ theme: "light", compact: true, favorites: ["apa", "custom", "desconhecido"] });
    const storage = armazenamento({ formare: legado });
    const perfis = criarRepositorio(storage);
    assert.deepEqual(perfis.perfis.filter(p => p.favorito).map(p => p.id).sort(), ["apa", "custom"]);
    assert.equal(perfis.favoritar("apa"), false);
    assert.equal(perfis.favoritar("tecnico"), true);

    const reaberto = criarRepositorio(storage);
    assert.deepEqual(reaberto.perfis.filter(p => p.favorito).map(p => p.id).sort(), ["custom", "tecnico"]);
    assert.equal(storage.getItem("formare"), legado);
});

test("mantém seis predefinições protegidas e permite editar, renomear e restaurar uma cópia", () => {
    const storage = armazenamento();
    const perfis = criarRepositorio(storage);
    const original = perfis.obter("abnt");
    assert.deepEqual(perfis.perfis.map(p => p.id).sort(), ["abnt", "apa", "custom", "escolar", "profissional", "tecnico"]);
    assert.ok(perfis.perfis.every(p => p.original));
    assert.throws(() => perfis.salvar(original.id, apa), /Duplique/);
    assert.throws(() => perfis.renomear(original.id, "Outro"), /Duplique/);
    assert.throws(() => perfis.restaurar(original.id), /Duplique/);
    assert.throws(() => perfis.excluir(original.id), /protegidas/);

    const copia = perfis.duplicar(original.id, "Relatório de campo");
    assert.equal(copia.original, false);
    assert.deepEqual(copia.configuracao, original.configuracao);

    const corpo = { fonte: "Georgia", tamanho: 11, entrelinhas: 1.5, primeiraLinha: 1.25 };
    const configuracao = {
        ...abnt, estilos: { corpo }, pagina: { margens: { esquerda: 3.5 } }, capa: false, folhaRosto: false,
    };
    const editado = perfis.salvar(copia.id, configuracao);
    assert.deepEqual(editado.configuracao.estilos.corpo, { ...original.configuracao.estilos.corpo, ...corpo });
    assert.equal(editado.configuracao.pagina.margens.esquerda, 3.5);
    assert.equal(editado.configuracao.capa, false);
    assert.equal(editado.configuracao.folhaRosto, false);
    assert.equal(perfis.renomear(copia.id, "  Relatório Aurora  ").nome, "Relatório Aurora");

    const reaberto = criarRepositorio(storage);
    assert.deepEqual(reaberto.obter(copia.id).configuracao, editado.configuracao);
    assert.deepEqual(reaberto.obter("abnt"), original);
    assert.deepEqual(reaberto.restaurar(copia.id).configuracao, original.configuracao);
    assert.equal(reaberto.obter(copia.id).nome, "Relatório Aurora");
});

test("rejeita nomes vazios, longos, com controle ou repetidos sem modificar o perfil", () => {
    const perfis = criarRepositorio(armazenamento());
    const local = perfis.criar("Relatório técnico Aurora", abnt);
    assert.throws(() => perfis.criar("", abnt), /caracteres/);
    assert.throws(() => perfis.criar("X".repeat(LIMITE_NOME_PERFIL + 1), abnt), /caracteres/);
    assert.throws(() => perfis.criar("Relatório\u0000", abnt), /caracteres/);
    assert.throws(() => perfis.duplicar("abnt", " abnt "), /Já existe/);
    assert.throws(() => perfis.criar("relatorio tecnico aurora", abnt), /Já existe/);
    assert.throws(() => perfis.renomear(local.id, "APA"), /Já existe/);
    assert.equal(perfis.obter(local.id).nome, local.nome);
});

test("restaura a última configuração ao reabrir e troca o padrão ao excluir", () => {
    const storage = armazenamento();
    const perfis = criarRepositorio(storage);
    const local = perfis.duplicar("apa", "Inventário Aurora");
    perfis.favoritar(local.id);
    perfis.definirPadrao(local.id);
    perfis.registrarUltima(local.id, local.configuracao);

    const reaberto = criarRepositorio(storage);
    assert.equal(reaberto.padrao, local.id);
    assert.deepEqual(reaberto.ultima, { id: local.id, configuracao: local.configuracao });
    reaberto.ultima.configuracao.base = "abnt";
    assert.equal(reaberto.ultima.configuracao.base, "apa");
    reaberto.excluir(local.id);

    const depois = criarRepositorio(storage);
    assert.equal(depois.padrao, "abnt");
    assert.deepEqual(depois.ultima, { id: "apa", configuracao: local.configuracao });
    assert.ok(depois.perfis.every(p => !p.favorito));
    assert.throws(() => depois.obter(local.id), /indisponível|não está disponível/);
});

test("exporta e importa um perfil versionado como cópia quando o nome já existe", () => {
    const perfis = criarRepositorio(armazenamento());
    const texto = perfis.exportar("abnt");
    const envelope = JSON.parse(texto);
    assert.deepEqual(Object.keys(envelope), ["esquema", "versao", "nome", "configuracao"]);
    assert.equal(envelope.esquema, "formare-perfil");
    assert.equal(envelope.versao, 1);

    const importado = perfis.importar(texto);
    assert.notEqual(importado.id, "abnt");
    assert.equal(importado.nome, "ABNT (importado)");
    assert.deepEqual(importado.configuracao, envelope.configuracao);
    assert.equal(perfis.importar(texto).nome, "ABNT (importado 2)");

    const novo = criarRepositorio(armazenamento());
    const recriado = novo.importar(perfis.exportar(importado.id));
    assert.equal(recriado.nome, importado.nome);
    assert.deepEqual(recriado.configuracao, envelope.configuracao);

    const configuracaoTemporaria = { ...abnt, capa: false };
    const rascunhoExportado = JSON.parse(novo.exportar(recriado.id, configuracaoTemporaria));
    assert.equal(rascunhoExportado.configuracao.capa, false);
    assert.equal(novo.obter(recriado.id).configuracao.capa, true);
});

test("importa até o limite UTF-8 e rejeita o byte excedente sem sobrescrever os dados", () => {
    const storage = armazenamento();
    const perfis = criarRepositorio(storage);
    const perfil = perfis.criar("Á".repeat(LIMITE_NOME_PERFIL), abnt);
    const texto = perfis.exportar(perfil.id);
    const noLimite = texto + " ".repeat(LIMITE_BYTES_PERFIL - Buffer.byteLength(texto));
    const importado = perfis.importar(noLimite);
    assert.ok(importado.nome.length <= LIMITE_NOME_PERFIL);

    const antes = storage.getItem(chave);
    assert.ok(noLimite.length + 1 < LIMITE_BYTES_PERFIL);
    assert.throws(() => perfis.importar(noLimite + " "), /64 KiB/);
    assert.equal(storage.getItem(chave), antes);
});

test("rejeita arquivos inválidos e dados do documento sem alterar o estado", () => {
    const storage = armazenamento();
    const perfis = criarRepositorio(storage);
    const perfil = perfis.duplicar("abnt", "Relatório Aurora");
    const antes = storage.getItem(chave);
    const envelope = JSON.parse(perfis.exportar(perfil.id));
    const dadosPrivados = { ...envelope.configuracao, author: "Equipe fictícia privada" };
    const cabecalhoPrivado = { ...abnt, pagina: { cabecalho: { texto: "Equipe fictícia privada" } } };
    const rodapePrivado = { ...abnt, pagina: { rodape: { texto: "Equipe fictícia privada" } } };
    const tentativas = [
        "{",
        "{}",
        JSON.stringify({ ...envelope, versao: 2 }),
        JSON.stringify({ ...envelope, esquema: "outro" }),
        JSON.stringify({ ...envelope, nome: "" }),
        JSON.stringify({ ...envelope, nomeDoArquivo: "ficticio.docx" }),
        JSON.stringify({ ...envelope, configuracao: dadosPrivados }),
        JSON.stringify({ ...envelope, configuracao: cabecalhoPrivado }),
        JSON.stringify({ ...envelope, configuracao: rodapePrivado }),
    ];
    for (const texto of tentativas) assert.throws(() => perfis.importar(texto));
    assert.throws(() => perfis.salvar(perfil.id, dadosPrivados));
    assert.throws(() => perfis.registrarUltima(perfil.id, dadosPrivados));
    assert.throws(() => perfis.exportar(perfil.id, dadosPrivados));
    assert.equal(storage.getItem(chave), antes);
    assert.doesNotMatch(perfis.exportar(perfil.id), /Equipe fictícia privada|ficticio\.docx/u);
});

test("mantém o uso em memória quando a leitura ou a gravação do armazenamento falhar", () => {
    const storage = {
        getItem() { throw new Error("Bloqueado"); },
        setItem() { throw new Error("Cota"); },
    };
    const perfis = criarRepositorio(storage);
    assert.match(perfis.aviso, /nesta sessão/u);
    const criado = perfis.criar("Relatório Aurora", abnt);
    assert.equal(perfis.obter(criado.id).nome, criado.nome);
    assert.match(perfis.aviso, /nesta sessão/u);
    assert.equal(criarRepositorio(storage).perfis.length, 6);
});

test("recarrega as predefinições e favoritos anteriores se o armazenamento contiver dados inválidos", () => {
    const storage = armazenamento({ [chave]: "{", formare: '{"favorites":["apa"]}' });
    const perfis = criarRepositorio(storage);
    assert.match(perfis.aviso, /inválidos/u);
    assert.equal(perfis.padrao, "abnt");
    assert.equal(perfis.ultima, null);
    assert.equal(perfis.obter("apa").favorito, true);
    const criado = perfis.criar("Relatório Aurora", abnt);
    assert.equal(perfis.aviso, "");
    assert.equal(criarRepositorio(storage).obter(criado.id).nome, criado.nome);
});
