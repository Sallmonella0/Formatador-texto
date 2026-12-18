const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const JSZip = require("jszip");
const app = require("../../server");
const { lerXml, W } = require("../../xml");
const { amostraProtecao, amostraCampos, amostraFolhas, amostraSemCapa } = require("../fixtures/protecao");

const { amostraEstruturas } = require("../fixtures/estruturas");

const config = {
    versao: 1, base: "abnt", capa: false, folhaRosto: false,
    estilos: { corpo: { fonte: "Georgia" }, nivel1: { cor: "A31621" } },
};
const pedido = modo => ({ modo, config });
let servidor, url, entrada, original;

test.before(async () => {
    entrada = await amostraProtecao();
    original = await ler(entrada);
    servidor = app.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    url = "http://127.0.0.1:" + servidor.address().port;
});
test.after(() => servidor?.[Symbol.asyncDispose]());

async function enviar(rota, options, arquivo = entrada) {
    const body = new FormData();
    body.append("file", new Blob([arquivo]), "teste.docx");
    body.append("options", JSON.stringify(options));
    const resposta = await fetch(url + rota, { method: "POST", body });
    assert.equal(resposta.headers.get("cache-control"), "no-store");
    return resposta;
}

async function baixar(options, arquivo) {
    const res = await enviar("/formatar", options, arquivo);
    assert.equal(res.status, 200, res.ok ? undefined : await res.text());
    return Buffer.from(await res.arrayBuffer());
}

async function ler(bytes) {
    const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
    return { zip, doc: await lerXml(zip, "word/document.xml") };
}

const elementos = (no, nome) => Array.from(no.getElementsByTagNameNS(W, nome));
const attr = (no, nome) => no?.getAttributeNS(W, nome);
const paragrafos = doc => elementos(doc, "p");
const comTexto = (doc, texto) => paragrafos(doc).find(p => texto === elementos(p, "t").map(t => t.textContent).join(""));
const estiloP = p => attr(elementos(p, "pStyle")[0], "val");

test("TOC fragmentado protege resultados numerados mesmo após fechar um PAGEREF interno", async () => {
    const { doc } = await ler(await baixar(pedido("completo")));
    assert.equal(paragrafos(doc).filter(p => estiloP(p) === "Heading1").length, 2);
    assert.deepEqual(paragrafos(doc).slice(4, 9).map(String), paragrafos(original.doc).slice(4, 9).map(String));
});

test("capa em Normal preserva propriedades diretas e a quebra de encerramento", async () => {
    const { doc } = await ler(await baixar(pedido("completo")));
    assert.deepEqual(paragrafos(doc).slice(0, 4).map(String), paragrafos(original.doc).slice(0, 4).map(String));
    assert.equal(attr(elementos(comTexto(doc, "O percurso começou ao amanhecer."), "rFonts")[0], "ascii"), "Georgia");
});

function conferirAtlas({ doc }) {
    assert.deepEqual(paragrafos(doc).slice(0, 9).map(String), paragrafos(original.doc).slice(0, 9).map(String));
    const titulos = paragrafos(doc).filter(p => estiloP(p) === "Heading1");
    assert.deepEqual(titulos.map(p => p.textContent), ["1 Caminhos", "2 Trilhas"]);
    assert.deepEqual(titulos.map(p => attr(elementos(p, "color")[0], "val")), ["A31621", "A31621"]);
    assert.equal(attr(elementos(comTexto(doc, "O percurso começou ao amanhecer."), "rFonts")[0], "ascii"), "Georgia");
    assert.equal(elementos(doc, "sectPr").length, 1);
    assert.deepEqual(elementos(doc, "t").map(t => t.textContent), elementos(original.doc, "t").map(t => t.textContent));
    for (const marca of ["bookmarkStart", "bookmarkEnd", "instrText", "fldChar", "hyperlink"]) {
        assert.deepEqual(elementos(doc, marca).map(String), elementos(original.doc, marca).map(String), marca);
    }
}

for (const modo of ["conservador", "academico", "completo"]) {
    test(`proteção automática, estilo herdado e segunda exportação HTTP em ${modo}`, async () => {
        const opcoes = pedido(modo);
        const primeira = await baixar(opcoes);
        const estilos = await original.zip.file("word/styles.xml").async("nodebuffer");
        for (const bytes of [primeira, await baixar(opcoes, primeira)]) {
            const saida = await ler(bytes);
            conferirAtlas(saida);
            assert.deepEqual(await saida.zip.file("word/styles.xml").async("nodebuffer"), estilos);
        }
    });
}

async function diagnosticar(arquivo) {
    const res = await enviar("/analisar", pedido("completo"), arquivo);
    assert.equal(res.status, 200);
    return res.json();
}

test("campos simples, listas geradas, estilos localizados e truncamento em outro prefixo XML", async () => {
    const arquivo = await amostraCampos();
    const antes = (await ler(arquivo)).doc;
    const { avisos, ambiguidades } = await diagnosticar(arquivo);
    assert.match(avisos.join(" "), /campo.*incomplet/iu);
    assert.deepEqual(ambiguidades, []);
    const { doc } = await ler(await baixar(pedido("completo"), arquivo));
    for (const marcador of [
        "4 Figura de exemplo7", "5 Tabela de exemplo8", "6 Entrada somente com estilo",
        "7 Entrada com estilo derivado", "8 Campo sem fechamento", "8 Detalhe de trilhas8", "ANEXOS CARTOGRÁFICOS",
    ]) {
        const antesDoCampo = comTexto(antes, marcador);
        assert.ok(antesDoCampo, marcador);
        assert.equal(String(comTexto(doc, marcador)), String(antesDoCampo), marcador);
    }
    assert.deepEqual(elementos(doc, "fldSimple").map(String), elementos(antes, "fldSimple").map(String));
    assert.deepEqual(elementos(doc, "fldChar").map(String), elementos(antes, "fldChar").map(String));
    assert.deepEqual(elementos(doc, "instrText").map(String), elementos(antes, "instrText").map(String));
    assert.equal(estiloP(comTexto(doc, "9 Trilhas numeradas")), "Heading1");
    const corpo = comTexto(doc, "O texto depois do campo incompleto usa o perfil.");
    assert.equal(attr(elementos(corpo, "rFonts")[0], "ascii"), "Georgia");
});

test("documento sem capa começa com estilo de título elegível", async () => {
    const arquivo = await amostraSemCapa();
    const diagnostico = await diagnosticar(arquivo);
    assert.deepEqual(diagnostico.regioes, []);
    const { doc } = await ler(await baixar(pedido("completo"), arquivo));
    const titulo = comTexto(doc, "Título de um artigo");
    assert.equal(estiloP(titulo), "Title");
    assert.notEqual(attr(elementos(titulo, "sz")[0], "val"), "54");
});

test("capa e folha estilizadas sem quebra e bloco pré-textual são detectados", async () => {
    const arquivo = await amostraFolhas();
    const { regioes, secoes } = await diagnosticar(arquivo);
    assert.deepEqual(regioes.map(r => r.tipo), ["capa", "folhaRosto", "preTextual"]);
    assert.ok(regioes.every(r => r.geometriaCompartilhada));
    assert.deepEqual(secoes.map(s => [s.numero, s.orientacao]), [[1, "portrait"], [2, "landscape"]]);
    const { doc: original } = await ler(arquivo);
    const { doc } = await ler(await baixar(pedido("completo"), arquivo));
    assert.deepEqual(paragrafos(doc).slice(0, 6).map(String), paragrafos(original).slice(0, 6).map(String));
    assert.equal(attr(elementos(comTexto(doc, "Esta seção tem conteúdo textual."), "rFonts")[0], "ascii"), "Georgia");
});

test("escolhas de região e seção física alteram apenas o alcance escolhido", async () => {
    const arquivo = await amostraFolhas();
    const { regioes, secoes, revisaoDocumento } = await diagnosticar(arquivo);
    const opcoes = {
        ...pedido("completo"), revisaoDocumento,
        protecao: { regioes: { [regioes[0].id]: "formatar" }, secoes: [secoes[1].id] },
    };
    const { doc: original } = await ler(arquivo);
    const { doc } = await ler(await baixar(opcoes, arquivo));
    assert.notEqual(String(paragrafos(doc)[0]), String(paragrafos(original)[0]));
    assert.deepEqual(paragrafos(doc).slice(2, 6).map(String), paragrafos(original).slice(2, 6).map(String));
    assert.deepEqual(paragrafos(doc).slice(-2).map(String), paragrafos(original).slice(-2).map(String));
    const [retrato, paisagem] = elementos(doc, "sectPr");
    assert.notEqual(String(retrato), String(elementos(original, "sectPr")[0]));
    assert.equal(String(paisagem), String(elementos(original, "sectPr")[1]));
});

test("uma seção protegida conserva o cabeçalho e o rodapé herdados", async () => {
    const arquivo = await amostraEstruturas();
    const { revisaoDocumento, secoes } = await diagnosticar(arquivo);
    const antes = await ler(arquivo);
    const opcoes = {
        ...pedido("completo"),
        config: { ...config, pagina: { cabecalho: { ativo: true }, rodape: { ativo: true } } },
        dados: { cabecalho: "Cabeçalho adicional", rodape: "Rodapé adicional" },
        revisaoDocumento,
    };
    const comProtecao = await ler(await baixar({ ...opcoes, protecao: { secoes: [secoes[1].id] } }, arquivo));
    const semProtecao = await ler(await baixar(opcoes, arquivo));
    for (const parte of ["header1.xml", "footer1.xml"]) {
        const lerParte = entrada => entrada.zip.file("word/" + parte).async("string");
        assert.equal(await lerParte(comProtecao), await lerParte(antes));
        assert.notEqual(await lerParte(semProtecao), await lerParte(antes));
    }
    assert.equal(String(elementos(comProtecao.doc, "sectPr")[1]), String(elementos(antes.doc, "sectPr")[1]));
    const comum = comTexto(comProtecao.doc, "  Variação ácida.  ");
    assert.equal(attr(elementos(comum, "rFonts")[0], "ascii"), "Georgia");
});

test("opções de proteção exigem os IDs da análise do mesmo arquivo", async () => {
    const arquivo = await amostraFolhas();
    const d = await diagnosticar(arquivo);
    assert.match(d.revisaoDocumento, /^[0-9a-f]{64}$/u);
    assert.deepEqual(await diagnosticar(arquivo), d);
    const atlas = await diagnosticar(entrada);
    assert.deepEqual(atlas.ambiguidades, [], "cabeçalho da capa fora da revisão de parágrafos");
    const pedidosInvalidos = [
        [{ protecao: { regioes: { [d.regioes[0].id]: "formatar" } } }, arquivo],
        [{ revisaoDocumento: d.revisaoDocumento, protecao: { regioes: { [d.regioes[0].id]: "editar" } } }, arquivo],
        [{ revisaoDocumento: d.revisaoDocumento, protecao: { regioes: { "regiao-999": "original" } } }, arquivo],
        [{ revisaoDocumento: d.revisaoDocumento, protecao: { secoes: ["secao-999"] } }, arquivo],
        [{ revisaoDocumento: d.revisaoDocumento, protecao: { secoes: [d.secoes[0].id, d.secoes[0].id] } }, arquivo],
        [{ revisaoDocumento: d.revisaoDocumento, protecao: { novaCapa: "substituir" } }, arquivo],
        [{ revisaoDocumento: d.revisaoDocumento, protecao: { secoes: [d.secoes[0].id] } },
            await amostraFolhas("Outro atlas")],
    ];
    for (const [extra, bytes] of pedidosInvalidos) {
        const res = await enviar("/formatar", { ...pedido("completo"), ...extra }, bytes);
        assert.equal(res.status, 400, JSON.stringify(extra));
    }
});

test("nova capa e nova folha exigem escolha explícita e não se repetem", async () => {
    const arquivo = await amostraFolhas();
    const d = await diagnosticar(arquivo);
    const opcoes = {
        ...pedido("completo"), config: { ...config, capa: true, folhaRosto: true },
        dados: { titulo: "Frente adicional", autores: "Equipe Solar", natureza: "Projeto fictício" },
    };
    const { doc: semConsentimento } = await ler(await baixar(opcoes, arquivo));
    assert.equal(elementos(semConsentimento, "sectPr").length, 2);
    assert.equal(elementos(semConsentimento, "t").filter(t => t.textContent === "Frente adicional").length, 0);

    const somenteFolha = await ler(await baixar({
        ...opcoes, revisaoDocumento: d.revisaoDocumento, protecao: { novaCapa: "manter", novaFolhaRosto: "adicionar" },
    }, arquivo));
    assert.equal(elementos(somenteFolha.doc, "sectPr").length, 3);
    assert.equal(elementos(somenteFolha.doc, "t").filter(t => t.textContent === "Frente adicional").length, 1);

    const protecao = { novaCapa: "adicionar", novaFolhaRosto: "adicionar" };
    const umaVez = await baixar({ ...opcoes, revisaoDocumento: d.revisaoDocumento, protecao }, arquivo);
    const segundaRevisao = await diagnosticar(umaVez);
    const duasVezes = await baixar({ ...opcoes, revisaoDocumento: segundaRevisao.revisaoDocumento, protecao }, umaVez);
    for (const bytes of [umaVez, duasVezes]) {
        const { doc } = await ler(bytes);
        assert.equal(elementos(doc, "sectPr").length, 4);
        assert.equal(elementos(doc, "t").filter(t => t.textContent === "Frente adicional").length, 2);
        assert.equal(elementos(doc, "t").filter(t => t.textContent === "Atlas das Folhas").length, 2);
    }
});

test("cliente legado preserva campos e conserva a opção histórica de capa onde não há capa detectada", async () => {
    const arquivo = await amostraSemCapa();
    const semCapa = await ler(await baixar({ style: "abnt", title: "Capa nova" }, arquivo));
    assert.ok(comTexto(semCapa.doc, "Capa nova"));
    const comCapa = await ler(await baixar({ style: "abnt", title: "Capa nova" }));
    assert.equal(comTexto(comCapa.doc, "Capa nova"), undefined);
    assert.deepEqual(paragrafos(comCapa.doc).slice(0, 9).map(String), paragrafos(original.doc).slice(0, 9).map(String));
});
