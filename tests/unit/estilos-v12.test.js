const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const { DOMParser } = require("@xmldom/xmldom");
const { formatDocx } = require("../../formatDocx");
const { atributo, elementos } = require("../fixtures/xml");

async function partes(buffer) {
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    return async nome => {
        const arquivo = zip.file("word/" + nome);
        assert.ok(arquivo, "Parte ausente: " + nome);
        return new DOMParser().parseFromString(await arquivo.async("string"), "application/xml");
    };
}

const estrutura = [
    { texto: "Exemplo de seção", tipo: "TITULO_SECCAO" },
    { texto: "Exemplo de texto.", tipo: "PARAGRAFO_NORMAL" },
];

for (const perfil of ["abnt", "apa", "custom"]) {
    test(perfil + " preserva o cabeçalho e o espaçamento historicamente aplicados", async () => {
        const autor = "Autoria fictícia";
        const ler = await partes(await formatDocx(estrutura, perfil, { author: autor }));
        const doc = await ler("document.xml");
        const titulo = elementos(doc, "w:p").find(p => p.textContent === estrutura[0].texto);
        const [espacamento] = elementos(titulo, "w:spacing");
        assert.equal(espacamento.getAttribute("w:before") || "", perfil === "abnt" ? "240" : "");
        assert.equal(espacamento.getAttribute("w:after") || "", perfil === "abnt" ? "120" : "");
        const relacoes = elementos(await ler("_rels/document.xml.rels"), "Relationship");
        const cabecalhos = elementos(doc, "w:headerReference");
        assert.equal(cabecalhos.length, 2);
        for (const ref of cabecalhos) {
            const relacao = relacoes.find(item => item.getAttribute("Id") === ref.getAttribute("r:id"));
            const xml = await ler(relacao.getAttribute("Target"));
            assert.equal(elementos(xml, "w:t").map(t => t.textContent).join(""), perfil === "abnt" ? "" : autor);
            assert.equal(atributo(xml, "w:jc", "w:val"), "right");
        }
    });
}

test("o legado mantém a seção inicial vazia e inicia o corpo em 2 sem opções novas", async () => {
    const ler = await partes(await formatDocx(estrutura));
    const doc = await ler("document.xml");
    const secoes = elementos(doc, "w:sectPr");
    const paragrafos = elementos(doc, "w:p");
    assert.equal(secoes.length, 2);
    assert.deepEqual(paragrafos.slice(0, 3).map(p => p.textContent), ["", "", ""]);
    assert.equal(atributo(secoes[1], "w:pgNumType", "w:start"), "2");
});

function estiloNomeado(xml, id) {
    const encontrados = elementos(xml, "w:style").filter(item => item.getAttribute("w:styleId") === id);
    assert.equal(encontrados.length, 1, "Estilo ausente ou duplicado: " + id);
    return encontrados[0];
}

function formatarComEstilos(estilos, texto = estrutura) {
    return formatDocx(texto, "abnt", { config: { versao: 1, capa: false, folhaRosto: false, estilos } });
}

test("aplica as opções de tipografia e parágrafo no estilo herdado pelo corpo", async () => {
    const original = "Mistura Ç\tábaco\núltima";
    const texto = [{ texto: original, tipo: "PARAGRAFO_NORMAL" }, ...estrutura];
    const ler = await partes(await formatarComEstilos({
        corpo: {
            fonte: "Georgia", tamanho: 11, cor: "A12B38",
            negrito: true, italico: true, sublinhado: true, tachado: true, capitalizacao: "maiusculas",
            alinhamento: "justificado", recuoEsquerdo: 1.75, recuoDireito: 1.1, primeiraLinha: 1.25,
            antes: 4.5, depois: 6, entrelinhas: 1.5, orfasViuvas: false, manterProximo: true, quebraAntes: true,
        },
    }, texto));

    const [paragrafo] = elementos(await ler("document.xml"), "w:p");
    assert.equal(elementos(paragrafo, "w:rPr").length, 0);
    assert.equal(elementos(paragrafo, "w:spacing").length, 0);
    const partesDoTexto = elementos(paragrafo, "*").filter(no => ["w:t", "w:tab", "w:br"].includes(no.tagName));
    assert.equal(partesDoTexto.map(no => ({ "w:tab": "\t", "w:br": "\n" })[no.tagName] ?? no.textContent).join(""), original);
    const style = atributo(paragrafo, "w:pStyle", "w:val");
    const corpo = estiloNomeado(await ler("styles.xml"), style);
    for (const escrita of ["ascii", "cs", "eastAsia", "hAnsi"]) {
        assert.equal(atributo(corpo, "w:rFonts", "w:" + escrita), "Georgia");
    }
    for (const [tag, valor] of Object.entries({ sz: "22", szCs: "22", color: "A12B38", u: "single", jc: "both", widowControl: "false" })) {
        assert.equal(atributo(corpo, "w:" + tag, "w:val"), valor);
    }
    for (const flag of ["b", "bCs", "i", "iCs", "strike", "caps", "keepNext", "pageBreakBefore"]) {
        const [elemento] = elementos(corpo, "w:" + flag);
        assert.ok(elemento, flag);
        assert.equal(elemento.hasAttribute("w:val"), false, flag);
    }
    for (const [chave, valor] of Object.entries({ before: "90", after: "120", line: "360", lineRule: "auto" })) {
        assert.equal(atributo(corpo, "w:spacing", "w:" + chave), valor);
    }
    for (const [chave, valor] of Object.entries({ left: "992", right: "624", firstLine: "709" })) {
        assert.equal(atributo(corpo, "w:ind", "w:" + chave), valor);
    }
    assert.equal(elementos(corpo, "w:ind")[0].hasAttribute("w:hanging"), false);
});

test("aplica variantes sem reescrever texto e restaura valores ausentes a partir da base", async () => {
    const ler = await partes(await formatarComEstilos({
        corpo: {
            recuoEsquerdo: 1.25, primeiraLinha: 0, recuoFrances: 1.25,
            capitalizacao: "versalete", entrelinhas: 1,
        },
        nivel1: { negrito: false, manterProximo: false, antes: 0, depois: 0 },
    }));
    const xml = await ler("styles.xml");
    const corpo = estiloNomeado(xml, "FormareCorpo");
    assert.equal(atributo(corpo, "w:ind", "w:hanging"), "709");
    assert.equal(elementos(corpo, "w:ind")[0].hasAttribute("w:firstLine"), false);
    assert.equal(elementos(corpo, "w:smallCaps").length, 1);
    assert.equal(elementos(corpo, "w:caps").length, 0);
    assert.equal(atributo(corpo, "w:spacing", "w:line"), "240");
    const nivel1 = estiloNomeado(xml, "Heading1");
    assert.equal(atributo(nivel1, "w:b", "w:val"), "false");
    assert.equal(atributo(nivel1, "w:keepNext", "w:val"), "false");
    assert.equal(atributo(nivel1, "w:spacing", "w:before"), "0");
    assert.equal(atributo(nivel1, "w:spacing", "w:after"), "0");
    assert.deepEqual(elementos(await ler("document.xml"), "w:p").map(p => p.textContent), estrutura.map(p => p.texto));

    const lerRestaurado = await partes(await formatarComEstilos({ corpo: {}, nivel1: {} }));
    const xmlRestaurado = await lerRestaurado("styles.xml");
    const corpoRestaurado = estiloNomeado(xmlRestaurado, "FormareCorpo");
    assert.equal(atributo(corpoRestaurado, "w:ind", "w:firstLine"), "720");
    assert.equal(atributo(corpoRestaurado, "w:caps", "w:val"), "false");
    assert.equal(atributo(corpoRestaurado, "w:spacing", "w:line"), "360");
    const nivel1Restaurado = estiloNomeado(xmlRestaurado, "Heading1");
    assert.equal(elementos(nivel1Restaurado, "w:b")[0].hasAttribute("w:val"), false);
    assert.equal(elementos(nivel1Restaurado, "w:keepNext")[0].hasAttribute("w:val"), false);
    assert.equal(atributo(nivel1Restaurado, "w:spacing", "w:before"), "240");
});

test("todas as categorias têm efeitos independentes e níveis de título navegáveis", async () => {
    const categorias = [
        ["corpo", "PARAGRAFO_NORMAL", "FormareCorpo"],
        ["titulo", "TITULO_DOCUMENTO", "Title"],
        ["subtitulo", "SUBTITULO_DOCUMENTO", "Subtitle"],
        ["nivel1", "TITULO_SECCAO", "Heading1", 0],
        ["nivel2", "SUBTITULO", "Heading2", 1],
        ["nivel3", "TITULO_NIVEL_3", "Heading3", 2],
        ["nivel4", "TITULO_NIVEL_4", "Heading4", 3],
        ["nivel5", "TITULO_NIVEL_5", "Heading5", 4],
        ["citacao", "CITACAO_LONGA", "Quote"],
        ["referencias", "REFERENCIA", "Bibliography"],
        ["legendas", "LEGENDA", "Caption"],
        ["notas", "NOTA", "FootnoteText"],
    ];
    const lerBase = await partes(await formatarComEstilos({}));
    const base = await lerBase("styles.xml");
    const texto = categorias.map(([chave, tipo]) => ({ texto: "Exemplo " + chave, tipo }));
    for (const [chave, , idAlterado] of categorias) {
        const ler = await partes(await formatarComEstilos({ [chave]: { fonte: "Georgia" } }, texto));
        const xml = await ler("styles.xml");
        const paragrafos = elementos(await ler("document.xml"), "w:p");
        assert.deepEqual(paragrafos.map(p => atributo(p, "w:pStyle", "w:val")), categorias.map(([, , id]) => id));
        assert.deepEqual(paragrafos.map(p => p.textContent), texto.map(p => p.texto));
        for (const [, , id, nivel] of categorias) {
            const estilo = estiloNomeado(xml, id);
            if (nivel !== undefined) assert.equal(atributo(estilo, "w:outlineLvl", "w:val"), String(nivel));
            if (id === idAlterado) assert.equal(atributo(estilo, "w:rFonts", "w:ascii"), "Georgia");
            else assert.equal(estilo.toString(), estiloNomeado(base, id).toString());
        }
    }
});
