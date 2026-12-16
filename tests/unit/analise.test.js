const test = require("node:test");
const assert = require("node:assert/strict");
const { analisarDocx, classificarParagrafo } = require("../../analisarDocx");
const { documento, citacao } = require("../fixtures/documentos");
const { amostraIrrigacao, itens, titulos, textoComControles } = require("../fixtures/irrigacao");

test("identifica títulos numerados, em maiúsculas e nomes de seções", () => {
    for (const texto of ["1. Objetivos", "ANÁLISE DOS DADOS", "  Considerações finais  "]) {
        assert.equal(classificarParagrafo(texto), "TITULO_SECCAO");
    }
});

test("identifica subtítulos pela numeração hierárquica", () => {
    assert.equal(classificarParagrafo("2.1 Objetivos específicos"), "SUBTITULO");
    assert.equal(classificarParagrafo("2.1.3. Hipóteses"), "SUBTITULO");
});

test("frases, datas, citações curtas e parágrafos vazios não viram títulos", () => {
    for (const texto of ["UMA FRASE.", "2025 foi um ano", "“Exemplo curto”", "Texto normal", ""]) {
        assert.equal(classificarParagrafo(texto), "PARAGRAFO_NORMAL");
    }
});

test("identifica citações longas por palavras ou linhas delimitadas por aspas", () => {
    assert.equal(classificarParagrafo(citacao), "CITACAO_LONGA");
    assert.equal(classificarParagrafo("«Um\nDois\nTrês\nQuatro»"), "CITACAO_LONGA");
});

test("prioriza estilo do Word, inclusive nomes em português, sobre a aparência do texto", async () => {
    const buffer = await documento([
        { text: "Um título com ponto.", style: "Heading1" },
        { text: "RESUMO", style: "LocalA" },
        { text: "1. Não é um título", style: "LocalB" },
    ], { paragraphStyles: [
        { id: "LocalA", name: "Título 2" },
        { id: "LocalB", name: "Citação intensa" },
    ] });
    assert.deepEqual(await analisarDocx(buffer), [
        { texto: "Um título com ponto.", tipo: "TITULO_SECCAO" },
        { texto: "RESUMO", tipo: "SUBTITULO" },
        { texto: "1. Não é um título", tipo: "CITACAO_LONGA" },
    ]);
});

test("distingue título, subtítulo e níveis independentes de seção", async () => {
    const estilos = [
        ["Title", "TITULO_DOCUMENTO"], ["Subtitle", "SUBTITULO_DOCUMENTO"],
        ["Heading1", "TITULO_SECCAO"], ["Heading2", "SUBTITULO"],
        ["Heading3", "TITULO_NIVEL_3"], ["Heading4", "TITULO_NIVEL_4"],
        ["Heading5", "TITULO_NIVEL_5"], ["Heading6", "SUBTITULO"],
    ];
    const text = "Texto com ponto final.";
    const buffer = await documento(estilos.map(([style]) => ({ text, style })));
    assert.deepEqual(await analisarDocx(buffer), estilos.map(([, tipo]) => ({ texto: text, tipo })));
});

test("reconhece estilos explícitos de corpo, referência, legenda e nota", async () => {
    const estilos = [
        ["Normal", "Normal", "PARAGRAFO_NORMAL"],
        ["FormareCorpo", "Corpo FORMARE", "PARAGRAFO_NORMAL"],
        ["Bibliography", "Bibliography", "REFERENCIA"],
        ["LocalLegenda", "Legenda", "LEGENDA"],
        ["LocalNota", "Texto de nota de rodapé", "NOTA"],
    ];
    const text = "INTRODUÇÃO";
    const buffer = await documento(estilos.map(([style]) => ({ text, style })), {
        paragraphStyles: estilos.filter(([id]) => id !== "Normal").map(([id, name]) => ({ id, name })),
    });
    assert.deepEqual(await analisarDocx(buffer), estilos.map(([, , tipo]) => ({ texto: text, tipo })));
});

test("reconhece a hierarquia e não interpreta itens numerados do Word como títulos", async () => {
    const paragrafos = await analisarDocx(await amostraIrrigacao());
    assert.deepEqual(paragrafos.slice(0, 3), [
        { texto: titulos[0], tipo: "TITULO_SECCAO" },
        { texto: titulos[1], tipo: "SUBTITULO" },
        { texto: titulos[2], tipo: "TITULO_NIVEL_3" },
    ]);
    assert.deepEqual(paragrafos.slice(3, 6), itens.map(texto => ({ texto, tipo: "PARAGRAFO_NORMAL" })));
    assert.equal(paragrafos[9].texto, `${textoComControles[0]}\t${textoComControles[1]}\n${textoComControles[2]}`);
});
