const assert = require("node:assert/strict");
const test = require("node:test");
const { Document, Packer, Paragraph } = require("docx");
const { DOMParser } = require("@xmldom/xmldom");
const JSZip = require("jszip");
const { aplicarMargensEspelhadas, criarSecoes } = require("../../secoesDocx");
const { resolverConfiguracao } = require("../../public/configuracao");
const { atributo, elementos } = require("../fixtures/xml");

const corpo = "Corpo fictício Ω";
const dados = {
    titulo: "Catálogo Aurora", subtitulo: "Amostras fictícias", autores: "Equipe Aurora\r\nGrupo Íris",
    instituicao: "Instituto Horizonte", curso: "Ciências", disciplina: "Botânica",
    professor: "Pessoa Docente", orientacao: "Pessoa Orientadora", coorientacao: "Pessoa Coorientadora",
    cidade: "Vila Aurora", ano: "2026", natureza: "Trabalho de pesquisa", tipo: "Relatório",
    cabecalho: "Cabeçalho fictício", rodape: "Rodapé fictício",
};

function perfilBase() {
    return {
        base: "abnt", capa: false, folhaRosto: false,
        pagina: {
            formato: "a4", largura: 18, altura: 24, orientacao: "retrato",
            margens: { superior: 2.5, direita: 1.5, inferior: 2, esquerda: 3.5 },
            espelhadas: false,
            cabecalho: { ativo: true, alinhamento: "esquerda", distancia: 0 },
            rodape: { ativo: true, alinhamento: "centro", distancia: 1.25 },
            numeracao: { ativa: true, posicao: "rodape", alinhamento: "direita", inicio: 3, primeiraPagina: false },
        },
    };
}

async function abrir(perfil = perfilBase(), info = dados) {
    const sections = criarSecoes([new Paragraph(corpo)], perfil, info);
    const documento = new Document({ sections });
    if (perfil.pagina.espelhadas) aplicarMargensEspelhadas(documento);
    const zip = await JSZip.loadAsync(await Packer.toBuffer(documento), { checkCRC32: true });
    async function parte(nome) {
        return new DOMParser().parseFromString(await zip.file(`word/${nome}`).async("string"), "application/xml");
    }
    const xml = await parte("document.xml");
    const relacoes = await parte("_rels/document.xml.rels");
    async function faixa(secao, tipo, variante = "default") {
        const ref = elementos(secao, `w:${tipo}Reference`).find(no => no.getAttribute("w:type") === variante);
        assert.ok(ref, `Falta ${tipo} ${variante}`);
        const relacao = elementos(relacoes, "Relationship").find(no => no.getAttribute("Id") === ref.getAttribute("r:id"));
        assert.ok(relacao);
        return parte(relacao.getAttribute("Target"));
    }
    return { xml, secoes: elementos(xml, "w:sectPr"), parte, faixa };
}

function contarTexto(xml, texto) {
    return elementos(xml, "w:t").filter(no => no.textContent === texto).length;
}

function camposPage(xml) {
    return elementos(xml, "w:instrText").map(no => no.textContent.trim());
}

for (const [formato, w, h] of [
    ["a4", 11906, 16838],
    ["a3", 16838, 23811],
    ["carta", 12240, 15840],
    ["oficio", 12240, 18720],
    ["personalizado", 10205, 13606],
]) {
    test(`dimensões de ${formato} em retrato e paisagem`, async () => {
        for (const [orientacao, valor, largura, altura] of [
            ["retrato", "portrait", w, h], ["paisagem", "landscape", h, w],
        ]) {
            const perfil = resolverConfiguracao({
                versao: 1,
                pagina: { formato, orientacao, ...(formato === "personalizado" && { largura: 18, altura: 24 }) },
            });
            const { secoes: [secao] } = await abrir(perfil);
            assert.equal(atributo(secao, "w:pgSz", "w:orient"), valor);
            assert.equal(atributo(secao, "w:pgSz", "w:w"), String(largura));
            assert.equal(atributo(secao, "w:pgSz", "w:h"), String(altura));
        }
    });
}

test("margens espelhadas e distâncias, inclusive zero, aplicam-se às seções presentes", async () => {
    const perfil = perfilBase();
    perfil.capa = true;
    perfil.pagina.espelhadas = true;
    const { secoes, parte } = await abrir(perfil);
    const definicoes = await parte("settings.xml");
    assert.equal(elementos(definicoes, "w:mirrorMargins").length, 1);
    assert.equal(elementos(definicoes, "w:displayBackgroundShape")[0].nextSibling.nodeName, "w:mirrorMargins");
    for (const secao of secoes) {
        const lados = ["top", "right", "bottom", "left", "header", "footer"];
        assert.deepEqual(lados.map(lado => atributo(secao, "w:pgMar", `w:${lado}`)),
            ["1417", "850", "1134", "1984", "0", "709"]);
    }
    const outra = await abrir();
    assert.equal(elementos(await outra.parte("settings.xml"), "w:mirrorMargins").length, 0);
});

for (const [capa, folhaRosto] of [[false, false], [true, false], [false, true], [true, true]]) {
    test(`capa ${capa}, folha de rosto ${folhaRosto} e numeração contínua`, async () => {
        const perfil = { ...perfilBase(), capa, folhaRosto };
        const { secoes, xml, faixa } = await abrir(perfil);
        const quantidade = Number(capa) + Number(folhaRosto);
        assert.equal(secoes.length, quantidade + 1);
        assert.equal(contarTexto(xml, corpo), 1);
        for (const campo of ["titulo", "subtitulo", "instituicao", "curso", "cidade", "ano"]) {
            assert.equal(contarTexto(xml, dados[campo]), quantidade, campo);
        }
        for (const autor of dados.autores.split("\r\n")) assert.equal(contarTexto(xml, autor), quantidade);
        assert.equal(elementos(xml, "w:br").length, quantidade);
        for (const texto of [
            dados.tipo, dados.natureza, `Disciplina: ${dados.disciplina}`, `Professor(a): ${dados.professor}`,
            `Orientação: ${dados.orientacao}`, `Coorientação: ${dados.coorientacao}`,
        ]) assert.equal(contarTexto(xml, texto), quantidade ? 1 : 0, texto);

        const [primeira, ...seguintes] = secoes;
        assert.equal(atributo(primeira, "w:pgNumType", "w:start"), "3");
        assert.equal(elementos(primeira, "w:titlePg").length, 1);
        assert.deepEqual(camposPage(await faixa(primeira, "footer", "first")), []);
        const textoPrimeiroRodape = await faixa(primeira, "footer", "first");
        assert.equal(contarTexto(textoPrimeiroRodape, dados.rodape), 1);
        assert.equal(contarTexto(await faixa(primeira, "header", "first"), dados.cabecalho), 1);
        for (const secao of seguintes) {
            assert.equal(atributo(secao, "w:type", "w:val"), "nextPage");
            assert.equal(elementos(secao, "w:pgNumType")[0].hasAttribute("w:start"), false);
            assert.equal(elementos(secao, "w:titlePg").length, 0);
        }
        for (const secao of secoes) {
            const rodape = await faixa(secao, "footer");
            assert.deepEqual(camposPage(rodape), ["PAGE"]);
            assert.deepEqual(elementos(rodape, "w:jc").map(no => no.getAttribute("w:val")), ["center", "right"]);
            const cabecalho = await faixa(secao, "header");
            assert.equal(atributo(cabecalho, "w:jc", "w:val"), "left");
            assert.deepEqual(camposPage(cabecalho), []);
        }
    });
}

test("omite preliminares sem conteúdo e não insere quebra antes do corpo", async () => {
    const perfil = { ...perfilBase(), capa: true, folhaRosto: true };
    const { xml, secoes } = await abrir(perfil, { titulo: " \n\t ", autores: "" });
    assert.equal(secoes.length, 1);
    assert.equal(elementos(xml, "w:p").length, 1);
    assert.equal(contarTexto(xml, corpo), 1);
    assert.equal(elementos(xml, "w:type").length, 0);
});

test("posiciona PAGE no cabeçalho, mostra na primeira página e começa em zero", async () => {
    const perfil = perfilBase();
    Object.assign(perfil.pagina.numeracao, { posicao: "cabecalho", inicio: 0, primeiraPagina: true });
    perfil.pagina.cabecalho.ativo = false;
    perfil.pagina.rodape.ativo = false;
    const { secoes: [secao], faixa } = await abrir(perfil);
    assert.equal(elementos(secao, "w:titlePg").length, 0);
    assert.equal(elementos(secao, "w:footerReference").length, 0);
    assert.equal(atributo(secao, "w:pgNumType", "w:start"), "0");
    const cabecalho = await faixa(secao, "header");
    assert.deepEqual(camposPage(cabecalho), ["PAGE"]);
    assert.equal(contarTexto(cabecalho, dados.cabecalho), 0);
    assert.equal(atributo(cabecalho, "w:jc", "w:val"), "right");
});

test("desabilitar numeração mantém textos sem campo PAGE nem reinício de página", async () => {
    const perfil = perfilBase();
    perfil.pagina.numeracao.ativa = false;
    const { secoes: [secao], faixa } = await abrir(perfil);
    assert.equal(elementos(secao, "w:pgNumType")[0].hasAttribute("w:start"), false);
    assert.equal(elementos(secao, "w:titlePg").length, 0);
    for (const [parte, texto] of [["header", dados.cabecalho], ["footer", dados.rodape]]) {
        const xml = await faixa(secao, parte);
        assert.equal(contarTexto(xml, texto), 1);
        assert.deepEqual(camposPage(xml), []);
    }
});


test("os estilos de texto do corpo não contaminam capa, cabeçalho ou rodapé", async () => {
    const perfil = resolverConfiguracao({
        versao: 1, base: "abnt", capa: true,
        estilos: { corpo: { fonte: "Georgia", tamanho: 11 } },
        pagina: { cabecalho: { ativo: true } },
    });
    const { xml, secoes, faixa } = await abrir(perfil);
    assert.equal(atributo(xml, "w:rFonts", "w:ascii"), "Times New Roman");
    for (const tipo of ["header", "footer"]) {
        const parte = await faixa(secoes[0], tipo);
        assert.equal(atributo(parte, "w:rFonts", "w:ascii"), "Times New Roman");
    }
});
