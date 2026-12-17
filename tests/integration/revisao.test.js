const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const JSZip = require("jszip");
const app = require("../../server");
const { documento } = require("../fixtures/documentos");
const { lerXml, gravarXml, R } = require("../../xml");
const { elementos, atributo } = require("../fixtures/xml");

let servidor, url, entrada;
const opcoes = { config: { versao: 1 }, modo: "conservador" };

test.before(async () => {
    entrada = await documento(["CADERNO • 1", "CADERNO • 2", "Final."]);
    servidor = app.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    url = "http://127.0.0.1:" + servidor.address().port;
});
test.after(() => servidor[Symbol.asyncDispose]());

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
    return JSZip.loadAsync(await res.arrayBuffer(), { checkCRC32: true });
}

test("diagnóstico limitado, decisões explícitas e rejeição de índices alheios ao documento", async () => {
    const res = await enviar("/analisar", opcoes, await documento(Array(101).fill("LINHA")));
    const dados = await res.json();
    assert.equal(dados.ambiguidades.length, 100);
    assert.match(dados.avisos.join(), /100/);
    for (const extra of [{ modo: "outro" }, { revisao: { 0: false } }, { revisao: { 2: "nivel1" } }]) {
        assert.equal((await enviar("/formatar", { ...opcoes, ...extra })).status, 400);
    }
    const zip = await baixar({ ...opcoes, revisao: { 0: "original", 1: "nivel2" } });
    const p = elementos(await lerXml(zip, "word/document.xml"), "w:p");
    assert.equal(elementos(p[0], "w:pStyle").length, 0);
    assert.equal(atributo(p[1], "w:pStyle", "w:val"), "Heading2");
});

test("conservador sem ajustes preserva todas as partes e permite distâncias separadas", async () => {
    const antes = await JSZip.loadAsync(entrada);
    const depois = await baixar(opcoes);
    for (const parte of Object.values(antes.files).filter(p => !p.dir)) {
        assert.deepEqual(await depois.file(parte.name).async("nodebuffer"), await parte.async("nodebuffer"), parte.name);
    }
    const pagina = { cabecalho: { distancia: 2.2 }, rodape: { distancia: 2.8 } };
    const zip = await baixar({ ...opcoes, config: { versao: 1, pagina } });
    const doc = await lerXml(zip, "word/document.xml");
    assert.equal(atributo(doc, "w:pgMar", "w:header"), "1247");
    assert.equal(atributo(doc, "w:pgMar", "w:footer"), "1587");
    assert.equal(elementos(doc, "w:footerReference").length, 0);
});

test("registra estilos quando a parte opcional está ausente e resolve a nova relação ao reabrir", async () => {
    const zip = await JSZip.loadAsync(entrada);
    zip.remove("word/styles.xml");
    for (const nome of ["word/_rels/document.xml.rels", "[Content_Types].xml"]) {
        const doc = await lerXml(zip, nome);
        const alvo = elementos(doc, "*").find(n => n.getAttribute("Type") === R + "/styles" ||
            n.getAttribute("PartName") === "/word/styles.xml");
        alvo.parentNode.removeChild(alvo);
        gravarXml(zip, nome, doc);
    }
    const pedido = { config: { versao: 1, capa: false } };
    const saida = await baixar(pedido, await zip.generateAsync({ type: "nodebuffer" }));
    const rels = await lerXml(saida, "word/_rels/document.xml.rels");
    const rel = elementos(rels, "Relationship").find(n => n.getAttribute("Type") === R + "/styles");
    const estilos = await lerXml(saida, "word/" + rel.getAttribute("Target"));
    assert.equal(atributo(estilos, "w:style", "w:styleId"), "FormareCorpo");
    await baixar(pedido, await saida.generateAsync({ type: "nodebuffer" }));
});
