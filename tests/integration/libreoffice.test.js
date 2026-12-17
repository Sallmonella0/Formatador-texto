const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");
const JSZip = require("jszip");
const { processar } = require("../../trabalho");
const limites = require("../../limites");
const { lerOpcoes } = require("../../http/opcoes");
const { lerXml, W, R } = require("../../xml");

const buscar = (no, nome) => Array.from(no.getElementsByTagNameNS(W, nome));

test("DOCX do Writer preserva figura, hiperlink, estilos de caractere e células mescladas no DOCX personalizado", async () => {
    const arquivo = await readFile(join(__dirname, "../../examples/coleta.docx"));
    const opcoes = lerOpcoes(JSON.stringify({
        modo: "completo",
        config: {
            versao: 1, base: "abnt", capa: false, folhaRosto: false,
            estilos: { corpo: { fonte: "Georgia", tamanho: 11 } },
        },
    }));
    const { resultado, error } = await processar({ arquivo, limites, opcoes });
    assert.ok(resultado, error);
    const entrada = await JSZip.loadAsync(arquivo);
    const saida = await JSZip.loadAsync(resultado, { checkCRC32: true });
    for (const nome of ["word/media/image1.png", "word/numbering.xml", "word/theme/theme1.xml", "docProps/core.xml"]) {
        assert.deepEqual(await saida.file(nome).async("nodebuffer"), await entrada.file(nome).async("nodebuffer"));
    }

    const antes = await lerXml(entrada, "word/document.xml");
    const depois = await lerXml(saida, "word/document.xml");
    const textos = doc => buscar(doc, "t").map(n => n.textContent);
    assert.deepEqual(textos(depois), textos(antes));
    assert.equal(buscar(depois, "tbl")[0].toString(), buscar(antes, "tbl")[0].toString());
    assert.equal(buscar(depois, "gridSpan")[0].getAttributeNS(W, "val"), "2");
    assert.equal(buscar(depois, "numPr").length, 3);
    assert.equal(buscar(depois, "br")[0].getAttributeNS(W, "type"), "page");
    assert.equal(buscar(depois, "hyperlink")[0].getAttributeNS(R, "id"), "rId2");
    assert.equal(buscar(depois, "drawing")[0].getElementsByTagName("a:blip")[0].getAttributeNS(R, "embed"), "rId3");
    const relacoes = await lerXml(saida, "word/_rels/document.xml.rels");
    const alvos = new Map(Array.from(relacoes.getElementsByTagName("Relationship"),
        r => [r.getAttribute("Id"), r.getAttribute("Target")]));
    assert.equal(alvos.get("rId2"), "https://example.org/");
    assert.equal(alvos.get("rId3"), "media/image1.png");
    const noFinal = buscar(depois, "p").at(-1);
    assert.equal(buscar(noFinal, "rFonts")[0].getAttributeNS(W, "ascii"), "Georgia");
    assert.equal(buscar(noFinal, "sz")[0].getAttributeNS(W, "val"), "22");
    assert.deepEqual(buscar(depois, "rStyle").map(n => n.getAttributeNS(W, "val")),
        ["Strong", "Emphasis", "Hyperlink"]);
});
