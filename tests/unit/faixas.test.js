const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const { Document, Header, Footer, Paragraph, Packer, PageNumber, TextRun } = require("docx");
const { formatDocx } = require("../../formatDocx");
const { lerXml, gravarXml, W, R } = require("../../xml");
const { mesclarSecoes } = require("../../faixas");

async function amostra(numerado = false) {
    const header = new Header({ children: [new Paragraph("Cabeçalho anterior")] });
    const footer = new Footer({
        children: [new Paragraph({ children: [new TextRun({
            children: ["Rodapé anterior", ...(numerado ? [PageNumber.CURRENT] : [])],
        })] })],
    });
    const entrada = new Document({
        sections: [{
            headers: { default: header },
            footers: { default: footer },
            children: [new Paragraph("Corpo")],
        }],
    });
    return JSZip.loadAsync(await Packer.toBuffer(entrada));
}

async function aplicar(zip, config, modo = "completo") {
    const opcoes = { modo, config: { versao: 1, ...config }, dados: { titulo: "Exemplo", cabecalho: "Cabeçalho novo" } };
    const modelo = await JSZip.loadAsync(await formatDocx([], "abnt", opcoes));
    const doc = await lerXml(zip, "word/document.xml");
    await mesclarSecoes(zip, doc, modelo, await lerXml(modelo, "word/document.xml"), opcoes);
    gravarXml(zip, "word/document.xml", doc);
    const rels = await lerXml(zip, "word/_rels/document.xml.rels");
    const ids = new Map(Array.from(rels.getElementsByTagName("Relationship"), n => [n.getAttribute("Id"), n.getAttribute("Target")]));
    async function faixa(secao, tipo, variante) {
        const ref = Array.from(secao.getElementsByTagNameNS(W, tipo + "Reference"))
            .find(n => n.getAttributeNS(W, "type") === variante);
        return lerXml(zip, "word/" + ids.get(ref.getAttributeNS(R, "id")));
    }
    return { secoes: Array.from(doc.getElementsByTagNameNS(W, "sectPr")), faixa };
}

test("preserva faixas originais na primeira página sem número e soma texto sem duplicar na reabertura", async () => {
    const zip = await amostra();
    for (let i = 0; i < 2; i++) {
        const { secoes: [secao], faixa } = await aplicar(zip, {
            capa: false, folhaRosto: false, pagina: {
                cabecalho: { ativo: true }, numeracao: { ativa: true, primeiraPagina: false, inicio: 1 },
            },
        });
        assert.equal(secao.getElementsByTagNameNS(W, "pgNumType")[0].getAttributeNS(W, "start"), "1");
        for (const variante of ["first", "default"]) {
            const header = await faixa(secao, "header", variante);
            assert.equal(header.documentElement.textContent, "Cabeçalho anteriorCabeçalho novo");
            const footer = await faixa(secao, "footer", variante);
            assert.equal(footer.documentElement.textContent, variante === "first" ? "Rodapé anterior" : "Rodapé anteriorPAGE");
        }
    }
});

test("numeração original no rodapé impede PAGE redundante no cabeçalho", async () => {
    const zip = await amostra(true);
    const original = await zip.file("word/footer1.xml").async("nodebuffer");
    const { secoes: [secao], faixa } = await aplicar(zip, {
        capa: false, pagina: { numeracao: { ativa: true, posicao: "cabecalho" } },
    });
    assert.deepEqual(await zip.file("word/footer1.xml").async("nodebuffer"), original);
    assert.equal((await faixa(secao, "header", "default")).documentElement.textContent, "Cabeçalho anterior");
});

test("conservador aplica apenas a margem escolhida sem alterar as demais", async () => {
    const zip = await amostra();
    const antes = (await lerXml(zip, "word/document.xml")).getElementsByTagNameNS(W, "pgMar")[0];
    const { secoes: [secao] } = await aplicar(zip, {
        capa: false, pagina: { margens: { esquerda: 3.5 }, numeracao: { ativa: false } },
    }, "conservador");
    const depois = secao.getElementsByTagNameNS(W, "pgMar")[0];
    assert.equal(depois.getAttributeNS(W, "left"), "1984");
    for (const lado of ["right", "top", "bottom", "gutter", "header", "footer"]) {
        assert.equal(depois.getAttributeNS(W, lado), antes.getAttributeNS(W, lado));
    }
});

test("PAGE dividido após outro campo continua único no rodapé", async () => {
    const zip = await amostra(true);
    const nome = "word/footer1.xml";
    const doc = await lerXml(zip, nome);
    const instrucao = doc.getElementsByTagNameNS(W, "instrText")[0];
    const run = instrucao.parentNode;
    const paragrafo = run.parentNode;
    const data = paragrafo.cloneNode(true);
    data.getElementsByTagNameNS(W, "instrText")[0].textContent = " DATE ";
    paragrafo.parentNode.insertBefore(data, paragrafo);
    instrucao.textContent = " PA";
    const fim = instrucao.cloneNode(false);
    fim.textContent = "GE ";
    run.insertBefore(fim, instrucao.nextSibling);
    gravarXml(zip, nome, doc);
    const original = await zip.file(nome).async("nodebuffer");
    await aplicar(zip, { capa: false, pagina: { numeracao: { ativa: true } } });
    assert.deepEqual(await zip.file(nome).async("nodebuffer"), original);
});
