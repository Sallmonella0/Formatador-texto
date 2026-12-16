const test = require("node:test");
const assert = require("node:assert/strict");
const { analisarDocx, classificarParagrafo } = require("../../analisarDocx");
const { documento, citacao } = require("../fixtures/documentos");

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
