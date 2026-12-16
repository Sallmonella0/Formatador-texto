const test = require("node:test");
const assert = require("node:assert/strict");
const { formatDocx } = require("../../formatDocx");
const { capa, textos } = require("../fixtures/documentos");
const { abrirDocx, atributo, elementos } = require("../fixtures/xml");

const estrutura = [
    { tipo: "TITULO_SECCAO", texto: textos[0] },
    { tipo: "PARAGRAFO_NORMAL", texto: textos[1] },
    { tipo: "CITACAO_LONGA", texto: textos[2] },
];

const padroes = [
    { estilo: "abnt", fonte: "Times New Roman", tamanho: 24, linha: 360, margens: [1701, 1134, 1134, 1701] },
    { estilo: "apa", fonte: "Arial", tamanho: 22, linha: 480, margens: [1440, 1440, 1440, 1440] },
    { estilo: "custom", fonte: "Calibri", tamanho: 26, linha: 480, margens: [1440, 1440, 1440, 1440] },
];

for (const { estilo, fonte, tamanho, linha, margens } of padroes) {
    test(estilo + " aplica fonte, tamanho, entrelinha e recuos ao corpo e à citação", async () => {
        const { corpo } = await abrirDocx(await formatDocx(estrutura, estilo, capa));
        const [titulo, normal, citacao] = corpo;
        for (const p of corpo) assert.equal(atributo(p, "w:rFonts", "w:ascii"), fonte);
        assert.equal(atributo(titulo, "w:pStyle", "w:val"), "Heading1");
        assert.equal(atributo(titulo, "w:color", "w:val"), "000000");
        assert.equal(atributo(titulo, "w:ind", "w:firstLine"), "0");
        assert.equal(atributo(normal, "w:sz", "w:val"), String(tamanho));
        assert.equal(atributo(normal, "w:spacing", "w:line"), String(linha));
        assert.equal(atributo(normal, "w:ind", "w:firstLine"), "720");
        assert.equal(atributo(citacao, "w:pStyle", "w:val"), "Quote");
        assert.equal(atributo(citacao, "w:ind", "w:left"), estilo === "abnt" ? "2268" : "720");
        assert.equal(atributo(citacao, "w:sz", "w:val"), estilo === "abnt" ? "20" : String(tamanho));
        assert.equal(atributo(citacao, "w:spacing", "w:line"), estilo === "abnt" ? "240" : "480");
    });

    test(estilo + " aplica as margens nas duas seções", async () => {
        const { secoes } = await abrirDocx(await formatDocx(estrutura, estilo, capa));
        assert.equal(secoes.length, 2);
        for (const secao of secoes) {
            const lados = ["w:top", "w:right", "w:bottom", "w:left"];
            assert.deepEqual(lados.map(lado => Number(atributo(secao, "w:pgMar", lado))), margens);
        }
    });
}

test("centraliza os dados da capa e inicia o conteúdo na página seguinte", async () => {
    const doc = await abrirDocx(await formatDocx(estrutura, "abnt", capa));
    assert.deepEqual(doc.capa.map(p => p.textContent), [capa.institution, capa.title, capa.author]);
    for (const p of doc.capa) assert.equal(atributo(p, "w:jc", "w:val"), "center");
    assert.equal(atributo(doc.secoes[1], "w:type", "w:val"), "nextPage");
    assert.deepEqual(doc.corpo.map(p => p.textContent), textos);
});

test("omite o número na capa e usa o campo PAGE com numeração decimal a partir de 2", async () => {
    const { secoes, rodape } = await abrirDocx(await formatDocx(estrutura, "abnt", capa));
    const [primeira, segunda] = secoes;
    assert.equal(elementos(await rodape(primeira), "w:instrText").length, 0);
    assert.equal(atributo(segunda, "w:pgNumType", "w:start"), "2");
    assert.equal(atributo(segunda, "w:pgNumType", "w:fmt"), "decimal");
    const campos = elementos(await rodape(segunda), "w:instrText");
    assert.deepEqual(campos.map(c => c.textContent.trim()), ["PAGE"]);
});
