const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const { DOMParser } = require("@xmldom/xmldom");
const JSZip = require("jszip");
const app = require("../../server");
const { amostraIrrigacao, textos, titulos, textoComControles, dados, trechoMisto } = require("../fixtures/irrigacao");
const { abrirDocx, atributo, elementos } = require("../fixtures/xml");

let servidor, url, amostra;
const configuracaoRelatorio = {
    config: {
        versao: 1,
        base: "abnt",
        estilos: { corpo: { fonte: "Georgia", tamanho: 11, alinhamento: "justificado", recuoEsquerdo: 0, recuoDireito: 0, entrelinhas: 1.5, primeiraLinha: 1.25 } },
        pagina: { margens: { esquerda: 3.5, direita: 2, superior: 3, inferior: 2 } },
        capa: false,
        folhaRosto: false,
    },
};

test.before(async () => {
    amostra = await amostraIrrigacao();
    servidor = app.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    url = `http://127.0.0.1:${servidor.address().port}/formatar`;
});

test.after(() => servidor?.[Symbol.asyncDispose]());

async function formatar(options) {
    const dados = new FormData();
    dados.append("file", new Blob([amostra]), "irrigacao-ficticia.docx");
    if (options !== undefined) dados.append("options", JSON.stringify(options));
    const resposta = await fetch(url, { method: "POST", body: dados });
    assert.equal(resposta.status, 200, resposta.ok ? undefined : await resposta.text());
    assert.equal(resposta.headers.get("cache-control"), "no-store");
    assert.match(resposta.headers.get("content-disposition"), /^attachment; filename="formatado\.docx"$/);
    return Buffer.from(await resposta.arrayBuffer());
}

function lerTextos(paragrafos) {
    return paragrafos.map(p => elementos(p, "w:t").map(t => t.textContent).join("")).filter(Boolean);
}

async function lerDocumento(buffer) {
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    return new DOMParser().parseFromString(await zip.file("word/document.xml").async("string"), "application/xml");
}

function conferirHierarquia(paragrafos) {
    assert.deepEqual(lerTextos(paragrafos.slice(0, 3)), titulos);
    assert.deepEqual(paragrafos.slice(0, 3).map(p => atributo(p, "w:pStyle", "w:val")),
        ["Heading1", "Heading2", "Heading3"]);
}

test("a amostra de irrigação contém 52 blocos e a estrutura de referência", async () => {
    const xml = await lerDocumento(amostra);
    assert.equal(textos.length, 52);
    assert.deepEqual(lerTextos(elementos(xml, "w:p")), textos);
    assert.equal(elementos(xml, "w:tr").length, 6);
    for (const linha of elementos(xml, "w:tr")) assert.equal(elementos(linha, "w:tc").length, 4);
    assert.equal(elementos(xml, "w:numPr").length, 3);
    assert.equal(atributo(xml, "w:br", "w:type"), "page");
    assert.equal(elementos(xml, "w:br").length, 2);
    assert.equal(elementos(xml, "w:tab").length, 1);
    assert.equal(elementos(xml, "w:b").length, 1);
    assert.equal(elementos(xml, "w:i").length, 1);
});

for (const style of ["abnt", "apa", "custom"]) {
    test(`o cliente legado ${style} recebe os 52 blocos de irrigação em ordem`, async () => {
        const { capa, corpo } = await abrirDocx(await formatar({ style, title: "Relatório fictício" }));
        assert.deepEqual(lerTextos(capa), ["Relatório fictício"]);
        assert.deepEqual(lerTextos(corpo), textos);
        conferirHierarquia(corpo);
    });
}

test("o envio legado sem options mantém a capa sem texto e o corpo completo", async () => {
    const { capa, corpo, secoes } = await abrirDocx(await formatar());
    assert.deepEqual(lerTextos(capa), []);
    assert.deepEqual(lerTextos(corpo), textos);
    assert.equal(secoes.length, 2);
    assert.equal(atributo(secoes[1], "w:pgNumType", "w:start"), "2");
});

test("o relatório de campo sem capa começa no corpo e mantém texto, hierarquia e controles de linha", async () => {
    const xml = await lerDocumento(await formatar(configuracaoRelatorio));
    const corpo = elementos(xml, "w:p");
    assert.equal(elementos(xml, "w:sectPr").length, 1);
    assert.deepEqual(lerTextos(corpo), textos);
    conferirHierarquia(corpo);
    const paragrafo = corpo.find(p => lerTextos([p])[0] === textoComControles.join(""));
    assert.ok(paragrafo);
    assert.equal(atributo(paragrafo, "w:pStyle", "w:val"), "FormareCorpo");
    const partes = elementos(paragrafo, "*").filter(p => ["w:t", "w:tab", "w:br"].includes(p.tagName));
    assert.deepEqual(partes.map(p => p.textContent || p.tagName), [
        textoComControles[0], "w:tab", textoComControles[1], "w:br", textoComControles[2],
    ]);
});

async function partesOoXml(buffer) {
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    const partes = new Map();
    for (const [nome, entrada] of Object.entries(zip.files)) {
        if (entrada.dir) continue;
        const conteudo = await entrada.async("nodebuffer");
        partes.set(nome, nome === "docProps/core.xml" ? Buffer.from(conteudo.toString("utf8").replace(
            /(<dcterms:(created|modified)\b[^>]*>)[^<]*(<\/dcterms:\2>)/gu, "$1$3",
        )) : conteudo);
    }
    return partes;
}

test("duas exportações da irrigação são equivalentes em todas as partes OOXML", async () => {
    const primeira = await partesOoXml(await formatar(configuracaoRelatorio));
    const segunda = await partesOoXml(await formatar(configuracaoRelatorio));
    assert.deepEqual([...primeira.keys()].sort(), [...segunda.keys()].sort());
    assert.ok(primeira.has("word/_rels/document.xml.rels"));
    for (const [nome, conteudo] of primeira) {
        assert.ok(conteudo.equals(segunda.get(nome)), `Conteúdo diferente em ${nome}`);
    }
});

function conferirLista(paragrafos, definicoes) {
    const itens = paragrafos.filter(p => elementos(p, "w:numPr").length);
    assert.deepEqual(lerTextos(itens), textos.slice(3, 6));
    for (const item of itens) {
        const id = atributo(item, "w:numId", "w:val");
        const nivel = atributo(item, "w:ilvl", "w:val");
        const lista = elementos(definicoes, "w:num").find(n => n.getAttribute("w:numId") === id);
        const referencia = atributo(lista, "w:abstractNumId", "w:val");
        const esquema = elementos(definicoes, "w:abstractNum")
            .find(n => n.getAttribute("w:abstractNumId") === referencia);
        const definicao = elementos(esquema, "w:lvl").find(n => n.getAttribute("w:ilvl") === nivel);
        assert.equal(atributo(definicao, "w:numFmt", "w:val"), "decimal");
    }
}

// Da propriedade direta ao estilo e seus ancestrais, sem aceitar um estilo desacoplado.
function efetivo(paragrafo, estilos) {
    const fontes = [elementos(paragrafo, "w:r")[0], ...elementos(paragrafo, "w:pPr")];
    let id = elementos(paragrafo, "w:pStyle")[0]?.getAttribute("w:val");
    const visitados = new Set();
    while (id) {
        assert.ok(!visitados.has(id));
        visitados.add(id);
        const estilo = elementos(estilos, "w:style").find(e => e.getAttribute("w:styleId") === id);
        assert.ok(estilo, id);
        fontes.push(estilo);
        id = elementos(estilo, "w:basedOn")[0]?.getAttribute("w:val");
    }
    return (tag, campo = "val") => {
        for (const fonte of fontes) {
            const no = elementos(fonte, "w:" + tag)[0];
            if (no?.hasAttribute("w:" + campo)) return no.getAttribute("w:" + campo);
        }
        return undefined;
    };
}

function twips(valor, esperado) {
    assert.ok(Math.abs(Number(valor) - esperado) <= 1, `${valor} ≠ ${esperado} twips`);
}

test("o mesmo download combina o perfil efetivo e todas as estruturas da irrigação", async () => {
    const saida = await formatar(configuracaoRelatorio);
    const partes = await partesOoXml(saida);
    const xml = nome => new DOMParser().parseFromString(partes.get("word/" + nome + ".xml").toString(), "application/xml");
    const doc = xml("document");
    const corpo = elementos(doc, "w:p");
    assert.equal(elementos(doc, "w:sectPr").length, 1);
    assert.deepEqual(lerTextos(corpo), textos);
    conferirHierarquia(corpo);
    const estilo = efetivo(corpo[10], xml("styles"));
    assert.equal(estilo("rFonts", "ascii"), "Georgia");
    assert.equal(estilo("sz"), "22");
    assert.equal(estilo("jc"), "both");
    assert.equal(estilo("spacing", "line"), "360");
    assert.equal(estilo("spacing", "lineRule"), "auto");
    twips(estilo("ind", "left"), 0);
    twips(estilo("ind", "right"), 0);
    twips(estilo("ind", "firstLine"), 709);
    for (const [lado, valor] of Object.entries({ left: 1984, right: 1134, top: 1701, bottom: 1134 })) {
        twips(atributo(doc, "w:pgMar", "w:" + lado), valor);
    }
    assert.notEqual(atributo(await lerDocumento(amostra), "w:pgMar", "w:left"), atributo(doc, "w:pgMar", "w:left"));
    assert.equal(elementos(doc, "w:tbl").length, 1);
    const matriz = elementos(doc, "w:tr").map(linha => elementos(linha, "w:tc")
        .map(celula => lerTextos(elementos(celula, "w:p")).join("")));
    assert.deepEqual(matriz, dados);
    conferirLista(corpo, xml("numbering"));
    assert.equal(atributo(corpo[8], "w:br", "w:type"), "page");
    assert.deepEqual(elementos(corpo[9], "*").filter(n => ["w:t", "w:tab", "w:br"].includes(n.tagName))
        .map(n => n.textContent || n.tagName), ["Sensor", "w:tab", "Leitura", "w:br", "Acompanhamento"]);
    for (const [tag, palavra] of [["w:b", trechoMisto[1]], ["w:i", trechoMisto[3]]]) {
        const trecho = elementos(corpo[7], "w:r").find(r => r.textContent === palavra);
        const [efeito] = elementos(trecho, tag);
        assert.ok(efeito && !["0", "false"].includes(efeito.getAttribute("w:val")));
    }
});
