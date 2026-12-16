const assert = require("node:assert/strict");
const JSZip = require("jszip");
const { DOMParser } = require("@xmldom/xmldom");

function elementos(no, tag) {
    return Array.from(no.getElementsByTagName(tag));
}

function atributo(no, tag, nome) {
    const [elemento] = elementos(no, tag);
    assert.ok(elemento, "Elemento ausente: " + tag);
    assert.ok(elemento.hasAttribute(nome), "Atributo ausente: " + nome);
    return elemento.getAttribute(nome);
}

async function abrirDocx(buffer) {
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    async function lerXml(nome) {
        const parte = zip.file("word/" + nome);
        assert.ok(parte, "Parte ausente: " + nome);
        return new DOMParser().parseFromString(await parte.async("string"), "application/xml");
    }

    const xml = await lerXml("document.xml");
    const paragrafos = elementos(xml, "w:p");
    const divisao = paragrafos.findIndex(p => elementos(p, "w:sectPr").length);
    assert.ok(divisao >= 0, "Falta a separação entre capa e corpo");

    async function rodape(secao) {
        const id = atributo(secao, "w:footerReference", "r:id");
        const relacoes = await lerXml("_rels/document.xml.rels");
        const rel = elementos(relacoes, "Relationship").find(r => r.getAttribute("Id") === id);
        assert.ok(rel, "Referência ao rodapé inválida");
        return lerXml(rel.getAttribute("Target"));
    }

    return {
        capa: paragrafos.slice(0, divisao),
        corpo: paragrafos.slice(divisao + 1),
        secoes: elementos(xml, "w:sectPr"),
        rodape,
    };
}

module.exports = { abrirDocx, atributo, elementos };
