const test = require("node:test");
const assert = require("node:assert/strict");
const { Socket } = require("node:net");
const JSZip = require("jszip");
const { documento } = require("../fixtures/documentos");
const { validarIntegridade } = require("../../integridade");
const { validarPacote, ErroPacote } = require("../../pacote");
const { lerXml, gravarXml, W, R } = require("../../xml");
const limites = require("../../limites");

let entrada;
test.before(async () => { entrada = await documento(["Parágrafo fictício"]); });

const RELS = "word/_rels/document.xml.rels";
const DOC = "word/document.xml";

async function vincular(zip, alvo, tipo = "image", modo = "Internal", id = "foto") {
    const doc = await lerXml(zip, RELS);
    const rel = doc.createElementNS(doc.documentElement.namespaceURI, "Relationship");
    for (const [chave, valor] of Object.entries({ Id: id, Target: alvo, Type: R + "/" + tipo, TargetMode: modo })) {
        rel.setAttribute(chave, valor);
    }
    doc.documentElement.appendChild(rel);
    gravarXml(zip, RELS, doc);
}

test("resolve destinos absolutos e relativos à origem, sem consultar links externos", async t => {
    const zip = await JSZip.loadAsync(entrada);
    const rede = t.mock.method(Socket.prototype, "connect", () => { throw new Error(); });
    zip.file("media/imagem de teste.png", Buffer.from([1, 2]));
    await vincular(zip, "../media/imagem%20de%20teste.png");
    await vincular(zip, "/media/imagem%20de%20teste.png", "image", "Internal", "foto2");
    await vincular(zip, "https://example.invalid/link", "hyperlink", "External", "link");
    const antes = await zip.file(RELS).async("nodebuffer");
    assert.match((await validarIntegridade(zip)).join(), /links externos/);
    assert.equal(rede.mock.callCount(), 0);
    assert.deepEqual(await zip.file(RELS).async("nodebuffer"), antes);
});

test("detecta destinos ausentes, IDs repetidos, caminhos fora do pacote e recursos externos ativos", async () => {
    for (const valores of [
        ["ausente.png"], ["styles.xml", "styles", "Internal", "rId1"],
        ["../../word/styles.xml"], ["..%2Fstyles.xml"], ["//example.invalid/doc.xml"],
        ["https://example.invalid/a", "image", "External"],
        ["file:///privado", "hyperlink", "External"], ["https://example.invalid", "attachedTemplate", "External"],
    ]) {
        const zip = await JSZip.loadAsync(entrada);
        await vincular(zip, ...valores);
        await assert.rejects(validarIntegridade(zip), e => e instanceof ErroPacote && !e.message.includes("privado"));
    }
});

test("recusa referências sem ID correspondente e partes sem tipo de conteúdo", async () => {
    const zip = await JSZip.loadAsync(entrada);
    zip.file("word/sem-tipo.zzz", "opaco");
    await assert.rejects(validarIntegridade(zip), ErroPacote);
    zip.remove("word/sem-tipo.zzz");
    const doc = await lerXml(zip, DOC);
    doc.getElementsByTagNameNS(W, "p")[0].setAttributeNS(R, "r:id", "inexistente");
    gravarXml(zip, DOC, doc);
    await assert.rejects(validarIntegridade(zip), ErroPacote);
});

test("recusa assinatura, macros, ActiveX e contêiner protegido", async () => {
    for (const [nome, aviso] of [
        ["_xmlsignatures/sig1.xml", /assinatura/], ["word/vbaProject.bin", /macros/],
        ["word/activeX/activeX1.xml", /ativo/],
    ]) {
        const zip = await JSZip.loadAsync(entrada);
        zip.file(nome, "simulado");
        await assert.rejects(validarIntegridade(zip), aviso);
    }
    await assert.rejects(validarPacote(Buffer.from("d0cf11e0a1b11ae1", "hex"), limites), /criptografado/);
});

test("recusa campos ativos fragmentados e DTD inclusive em partes secundárias", async () => {
    const zip = await JSZip.loadAsync(entrada);
    const doc = await lerXml(zip, DOC);
    for (const texto of [" INCLU", "DETEXT "]) {
        const parte = doc.createElementNS(W, "w:instrText");
        parte.textContent = texto;
        doc.getElementsByTagNameNS(W, "r")[0].appendChild(parte);
    }
    gravarXml(zip, DOC, doc);
    await assert.rejects(validarIntegridade(zip), /campo ativo/);
    const outro = await JSZip.loadAsync(entrada);
    outro.file("word/comments.xml", '<!DOCTYPE teste SYSTEM "https://example.invalid/"><teste/>');
    await assert.rejects(validarIntegridade(outro), /XML/);
});

test("recusa caminhos de arquivo que seriam normalizados pelo JSZip", async () => {
    for (const nome of ["word/./x.xml", "word//x.xml", "../x.xml"]) {
        const zip = await JSZip.loadAsync(entrada);
        zip.file(nome, "<x/>");
        await assert.rejects(validarPacote(await zip.generateAsync({ type: "nodebuffer" }), limites));
    }
});
