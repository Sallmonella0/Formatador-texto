const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { once } = require("node:events");
const { posix } = require("node:path");
const test = require("node:test");
const { DOMParser } = require("@xmldom/xmldom");
const JSZip = require("jszip");
const app = require("../../server");
const { PREDEFINICOES } = require("../../public/configuracao");
const { amostraEstruturas } = require("../fixtures/estruturas");
const { atributo, elementos } = require("../fixtures/xml");

let servidor, url, amostra, original;

test.before(async () => {
    amostra = await amostraEstruturas();
    original = await ler(amostra);
    servidor = app.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    url = `http://127.0.0.1:${servidor.address().port}/formatar`;
});

test.after(() => servidor?.[Symbol.asyncDispose]());

async function baixar(arquivo, opcoes) {
    const formulario = new FormData();
    formulario.append("file", new Blob([arquivo]), "amostra.docx");
    formulario.append("options", JSON.stringify(opcoes));
    const resposta = await fetch(url, { method: "POST", body: formulario });
    assert.equal(resposta.status, 200, resposta.ok ? undefined : await resposta.text());
    return Buffer.from(await resposta.arrayBuffer());
}

async function ler(buffer) {
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    const hashes = new Map(), partes = new Map(), tipos = new Map(), relacoes = new Map();
    for (const [nome, entrada] of Object.entries(zip.files)) {
        if (entrada.dir) continue;
        const bytes = await entrada.async("nodebuffer");
        hashes.set(nome, createHash("sha256").update(bytes).digest("hex"));
        if (/\.(?:xml|rels)$/u.test(nome)) {
            partes.set(nome, new DOMParser().parseFromString(bytes.toString(), "application/xml"));
        }
    }
    const manifesto = partes.get("[Content_Types].xml");
    for (const nome of hashes.keys()) {
        if (nome === "[Content_Types].xml") continue;
        const tipo = elementos(manifesto, "Override").find(o => o.getAttribute("PartName") === "/" + nome) ??
            elementos(manifesto, "Default").find(o => o.getAttribute("Extension") === nome.split(".").at(-1));
        assert.ok(tipo?.getAttribute("ContentType"), nome);
        tipos.set(nome, tipo.getAttribute("ContentType"));
        if (!nome.endsWith(".rels")) continue;
        for (const rel of elementos(partes.get(nome), "Relationship")) {
            const chave = nome + "#" + rel.getAttribute("Id");
            assert.ok(!relacoes.has(chave), chave);
            const alvo = rel.getAttribute("Target");
            if (rel.getAttribute("TargetMode") !== "External") {
                const destino = posix.resolve("/", posix.dirname(posix.dirname(nome)), alvo).slice(1);
                assert.ok(hashes.has(destino), destino);
            }
            relacoes.set(chave, [rel.getAttribute("Type"), alvo, rel.getAttribute("TargetMode")]);
        }
    }
    return { hashes, tipos, relacoes, partes, doc: partes.get("word/document.xml") };
}

function estrutura(no) {
    if (no.nodeType === 3) return no.data;
    return [
        no.namespaceURI, no.localName,
        Array.from(no.attributes).filter(a => a.prefix !== "xmlns").map(a => [a.namespaceURI, a.localName, a.value]).sort(),
        Array.from(no.childNodes, estrutura),
    ];
}

function conferirEstruturas(saida) {
    for (const [nome, tipo] of original.tipos) assert.equal(saida.tipos.get(nome), tipo, nome);
    for (const [id, rel] of original.relacoes) assert.deepEqual(saida.relacoes.get(id), rel, id);
    for (const [nome, hash] of original.hashes) {
        if (["[Content_Types].xml", "word/document.xml", "word/styles.xml", "word/_rels/document.xml.rels",
            "word/footer1.xml"].includes(nome)) continue;
        assert.equal(saida.hashes.get(nome), hash, nome);
    }
    const { doc } = saida;
    const textos = xml => elementos(xml, "w:t").map(n => n.textContent);
    assert.deepEqual(textos(doc), textos(original.doc));
    assert.equal(atributo(doc, "w:pStyle", "w:val"), "Title");
    assert.equal(elementos(doc, "w:tbl").length, 2);
    assert.equal(elementos(elementos(doc, "w:tbl")[0], "w:tbl").length, 1);
    assert.equal(elementos(doc, "w:p").filter(p => p.getAttribute("teste:origem") === "local").length, 1);
    for (const p of elementos(doc, "w:p").filter(p => p.textContent.includes("RELATÓRIO DE CAMPO"))) {
        assert.doesNotMatch(elementos(p, "w:pStyle")[0]?.getAttribute("w:val") ?? "", /Heading|Title/iu);
        assert.equal(elementos(p, "w:outlineLvl").length, 0);
    }
    for (const tag of ["w:tbl", "w:tblPr", "w:tblGrid", "w:tcPr", "w:numPr", "w:drawing", "w:sym", "m:oMath",
        "w:hyperlink", "w:bookmarkStart", "w:bookmarkEnd", "w:fldSimple", "w:footnoteReference",
        "w:commentRangeStart", "w:commentRangeEnd", "w:commentReference", "w:ins", "w:del"]) {
        const esperado = elementos(original.doc, tag).map(estrutura);
        assert.ok(esperado.length, tag);
        assert.deepEqual(elementos(doc, tag).map(estrutura), esperado, tag);
    }
    assert.deepEqual(elementos(doc, "w:pgSz").map(s => s.getAttribute("w:orient")), ["portrait", "landscape"]);
}

const modos = ["conservador", "academico", "completo"];
for (const [i, base] of Object.keys(PREDEFINICOES).entries()) {
    const modo = modos[i % modos.length];
    test(`estrutura rica, dados do gráfico e mídias em ${base} / ${modo}`, async () => {
        const config = { versao: 1, base, capa: false, estilos: { corpo: { fonte: "Georgia" } } };
        const saida = await ler(await baixar(amostra, { modo, config }));
        conferirEstruturas(saida);
        const p = elementos(saida.doc, "w:p").find(p => p.hasAttribute("teste:origem"));
        assert.equal(atributo(p, "w:rFonts", "w:ascii"), modo === "academico" ? "Tahoma" : "Georgia");
        assert.equal(elementos(p, "w:i").length, 1);
        if (modo === "conservador") assert.equal(atributo(p, "w:ind", "w:left"), "100");
    });
}

function rodape(saida, secao, variante) {
    const ref = elementos(secao, "w:footerReference").find(n => n.getAttribute("w:type") === variante);
    const [, alvo] = saida.relacoes.get("word/_rels/document.xml.rels#" + ref.getAttribute("r:id"));
    return saida.partes.get(posix.resolve("/word", alvo).slice(1));
}

function paginas(xml) {
    return elementos(xml, "w:instrText").filter(n => n.textContent.trim() === "PAGE").length;
}

for (const capa of [false, true]) {
    for (const folhaRosto of [false, true]) {
        test(`segunda passagem com duas seções, capa=${capa}, rosto=${folhaRosto}`, async () => {
            const primeiraPagina = folhaRosto;
            const opcoes = {
                modo: "completo", dados: { titulo: "Registro inicial" },
                config: {
                    versao: 1, base: "abnt", capa, folhaRosto,
                    estilos: { corpo: { recuoEsquerdo: 1.25, primeiraLinha: 1.27 } },
                    pagina: { numeracao: { ativa: true, inicio: 1, primeiraPagina } },
                },
            };
            const folhas = Number(capa) + Number(folhaRosto);
            let arquivo = amostra;
            for (let rodada = 1; rodada <= 2; rodada++) {
                arquivo = await baixar(arquivo, opcoes);
                const saida = await ler(arquivo);
                const { doc } = saida;
                const secoes = elementos(doc, "w:sectPr");
                assert.equal(secoes.length, folhas + 2);
                assert.equal(elementos(doc, "w:t").filter(t => t.textContent === "Registro inicial").length, folhas);
                const p = elementos(doc, "w:p").find(p => p.hasAttribute("teste:origem"));
                assert.equal(atributo(p, "w:ind", "w:left"), "709");
                assert.equal(atributo(p, "w:ind", "w:firstLine"), "720");
                assert.equal(atributo(secoes[0], "w:pgNumType", "w:start"), "1");
                assert.equal(elementos(doc, "w:pgNumType").filter(n => n.hasAttribute("w:start")).length, 1);
                assert.equal(elementos(secoes[0], "w:titlePg").length, primeiraPagina ? 0 : 1);
                if (!primeiraPagina) assert.equal(paginas(rodape(saida, secoes[0], "first")), 0);
                for (const secao of secoes.slice(0, folhas + 1)) {
                    assert.equal(paginas(rodape(saida, secao, "default")), 1);
                }
                assert.match(rodape(saida, secoes[folhas], "default").textContent ?? rodape(saida, secoes[folhas], "default").documentElement.textContent, /Rodapé original/u);
                assert.equal(atributo(secoes[folhas], "w:headerReference", "r:id"), "topo");
            }
        });
    }
}
