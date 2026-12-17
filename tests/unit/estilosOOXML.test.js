const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const { W, lerXml } = require("../../xml");
const { formatDocx } = require("../../formatDocx");
const { aplicarEstilos, ambiguidades } = require("../../estilosOOXML");
const { atributo, elementos } = require("../fixtures/xml");

async function preparar(corpo, estilos = "") {
    const zip = new JSZip();
    zip.file("doc", `<w:document xmlns:w="${W}"><w:body>${corpo}</w:body></w:document>`);
    zip.file("estilos", `<w:styles xmlns:w="${W}">${estilos}</w:styles>`);
    const doc = await lerXml(zip, "doc");
    const originais = await lerXml(zip, "estilos");
    async function aplicar(modo, ajustes, revisao) {
        const config = { versao: 1, base: "abnt", estilos: ajustes };
        const modelo = await JSZip.loadAsync(await formatDocx([], "abnt", { config }));
        aplicarEstilos(doc, originais, await lerXml(modelo, "word/document.xml"),
            await lerXml(modelo, "word/styles.xml"), { modo, config, revisao });
    }
    return { doc, originais, aplicar };
}

test("conservador isola cada atributo e respeita ênfase local e propriedades de extensão", async () => {
    const { doc, originais, aplicar } = await preparar(`
        <w:p><w:pPr><w:spacing w:before="111" w:line="200"/>
        <w:ind w:start="800" w:end="400" w:hanging="300"/></w:pPr>
        <w:r><w:rPr><w:rFonts w:asciiTheme="minorHAnsi" xmlns:x="urn:extra" x:marca="ABC"/>
        <w:b/><w:sz w:val="28"/></w:rPr><w:t>Texto.</w:t></w:r></w:p>`);
    await aplicar("conservador", { corpo: { fonte: "Georgia", primeiraLinha: 1.27, recuoEsquerdo: 1.25, antes: 0 } });
    assert.equal(atributo(doc, "w:rFonts", "w:ascii"), "Georgia");
    assert.equal(atributo(doc, "w:rFonts", "x:marca"), "ABC");
    assert.ok(!elementos(doc, "w:rFonts")[0].hasAttribute("w:asciiTheme"));
    assert.equal(atributo(doc, "w:sz", "w:val"), "28");
    assert.equal(atributo(doc, "w:spacing", "w:before"), "0");
    assert.equal(atributo(doc, "w:spacing", "w:line"), "200");
    assert.equal(atributo(doc, "w:ind", "w:left"), "709");
    assert.equal(atributo(doc, "w:ind", "w:firstLine"), "720");
    assert.equal(atributo(doc, "w:ind", "w:end"), "400");
    assert.ok(!elementos(doc, "w:ind")[0].hasAttribute("w:hanging"));
    assert.ok(!elementos(doc, "w:ind")[0].hasAttribute("w:start"));
    assert.equal(elementos(doc, "w:b").length, 1);
    assert.equal(elementos(doc, "w:jc").length, 0);
    assert.equal(elementos(originais, "w:style").length, 0);
});

test("acadêmico considera nível, protege listas e aceita revisão sem alterar estilos globais", async () => {
    const { doc, originais, aplicar } = await preparar(`
        <w:p><w:r><w:t>INTRODUÇÃO • 1</w:t></w:r></w:p>
        <w:p><w:r><w:t>INTRODUÇÃO • 2</w:t></w:r></w:p>
        <w:p><w:pPr><w:outlineLvl w:val="2"/></w:pPr><w:r><w:t>Parte.</w:t></w:r></w:p>
        <w:p><w:pPr><w:numPr><w:numId w:val="2"/></w:numPr></w:pPr><w:r><w:t>LISTA</w:t></w:r></w:p>
        <w:p><w:r><w:t>Texto sem estilo.</w:t></w:r></w:p>`,
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="Heading 2"/></w:style>');
    assert.deepEqual(ambiguidades(doc), [{ id: 0, texto: "INTRODUÇÃO • 1" }, { id: 1, texto: "INTRODUÇÃO • 2" }]);
    const antes = elementos(doc, "w:p").map(p => p.toString());
    const estilo = elementos(originais, "w:style")[0].toString();
    await aplicar("academico", { nivel2: { fonte: "Arial" }, nivel3: { fonte: "Georgia" } },
        { 0: "original", 1: "nivel2" });
    const p = elementos(doc, "w:p");
    for (const i of [0, 3, 4]) assert.equal(p[i].toString(), antes[i]);
    assert.equal(atributo(p[1], "w:pStyle", "w:val"), "Heading2");
    assert.equal(atributo(p[1], "w:rFonts", "w:ascii"), "Arial");
    assert.equal(elementos(originais, "w:style")[0].toString(), estilo);
    assert.equal(atributo(p[2], "w:pStyle", "w:val"), "Heading3");
    assert.equal(atributo(elementos(originais, "w:style")[1], "w:rFonts", "w:ascii"), "Georgia");
});

test("completo evita colisão com estilo homônimo e não toca em alterações rastreadas", async () => {
    const { doc, originais, aplicar } = await preparar(`<w:p><w:r><w:t>Texto.</w:t></w:r>
        <w:ins w:id="5"><w:r><w:t>Revisão</w:t></w:r></w:ins></w:p>`,
    '<w:style w:type="character" w:styleId="FormareCorpo"><w:name w:val="Local"/></w:style>');
    const estilo = originais.toString();
    const revisao = elementos(doc, "w:ins")[0].toString();
    await aplicar("completo", { corpo: { fonte: "Georgia" } });
    assert.equal(atributo(doc, "w:rFonts", "w:ascii"), "Georgia");
    assert.equal(elementos(doc, "w:pStyle").length, 0);
    assert.equal(originais.toString(), estilo);
    assert.equal(elementos(doc, "w:ins")[0].toString(), revisao);
});

test("lista e itálico herdados sobrevivem à mudança de fonte mesmo em cadeia circular", async () => {
    const { doc, aplicar } = await preparar(
        '<w:p><w:pPr><w:pStyle w:val="Local"/></w:pPr><w:r><w:t>Item.</w:t></w:r></w:p>',
        '<w:style w:styleId="Local"><w:basedOn w:val="Pai"/></w:style>' +
        '<w:style w:styleId="Pai"><w:basedOn w:val="Local"/><w:pPr><w:numPr><w:numId w:val="3"/></w:numPr></w:pPr>' +
        '<w:rPr><w:i/></w:rPr></w:style>');
    await aplicar("completo", { corpo: { fonte: "Georgia" } });
    assert.equal(atributo(doc, "w:rFonts", "w:ascii"), "Georgia");
    for (const tag of ["w:ind", "w:i"]) assert.equal(elementos(doc, tag).length, 0);
});
