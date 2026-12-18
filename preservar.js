const JSZip = require("jszip");
const { W, R, lerXml, gravarXml } = require("./xml");
const { indiceEstilos } = require("./estruturaOOXML");
const { analisarCampos } = require("./camposOOXML");
const { analisarRegioes, selecionarProtecao } = require("./regioesOOXML");
const { CATEGORIAS } = require("./formatDocx");
const { aplicarEstilos, ambiguidades } = require("./estilosOOXML");
const { mesclarSecoes, abrirPartes, destino } = require("./faixas");
const { validarIntegridade } = require("./integridade");
const { ErroPacote } = require("./pacote");

const PRINCIPAL = "word/document.xml";
const ESTILOS = "word/styles.xml";

function preparar(doc) {
    for (const [prefixo, uri] of [["w", W], ["r", R]]) {
        const raiz = doc.documentElement;
        const atual = raiz.lookupNamespaceURI(prefixo);
        if (atual && atual !== uri) throw new ErroPacote("Prefixos de namespace incompatíveis.");
        if (!atual) raiz.setAttributeNS("http://www.w3.org/2000/xmlns/", "xmlns:" + prefixo, uri);
    }
}

async function abrir(pacote, revisaoDocumento) {
    const zip = await JSZip.loadAsync(pacote);
    const avisos = await validarIntegridade(zip);
    const documento = await lerXml(zip, PRINCIPAL);
    const nos = nome => Array.from(documento.getElementsByTagNameNS(W, nome));
    if (nos("body").length !== 1 || documento.documentElement.namespaceURI !== W) {
        throw new ErroPacote("Estrutura WordprocessingML incompatível.");
    }
    if (!nos("t").some(no => no.textContent.trim())) throw new ErroPacote("O documento não contém texto.");
    if (nos("sectPr").length > 1) avisos.push("Confira as seções, orientações e reinícios de página no editor de destino.");
    if (nos("headerReference").length || nos("footerReference").length) {
        avisos.push("Cabeçalhos, rodapés e campos PAGE existentes têm prioridade. Confira a posição e a visibilidade da numeração.");
    }
    if (nos("tbl").length) avisos.push("Tabelas mantêm a formatação original das células para evitar sobreposição do texto.");
    if (["fldChar", "fldSimple", "hyperlink", "ins", "del", "sdt", "drawing"].some(tag => nos(tag).length)) {
        avisos.push("Elementos especiais mantêm sua estrutura. Campos, vínculos, revisões e áreas protegidas podem conservar a formatação original.");
    }
    const partes = await abrirPartes(zip);
    const rel = [...partes.ids.values()].find(no => no.getAttribute("Type") === R + "/styles");
    const caminho = rel && destino(rel, "styles");
    const estilos = rel ? await lerXml(zip, caminho) :
        documento.implementation.createDocument(W, "w:styles", null);
    const indice = indiceEstilos(estilos);
    const campos = analisarCampos(nos("body")[0], indice);
    const mapa = analisarRegioes(nos("body")[0], indice, campos.gerados);
    if (campos.incompleto) {
        avisos.push("Foi encontrado um campo incompleto. Os parágrafos identificáveis do campo conservam a formatação.");
    }
    const todas = ambiguidades(documento, campos.bloqueados, selecionarProtecao(mapa).blocos);
    if (todas.length > 100) avisos.push("A revisão mostra as primeiras 100 ambiguidades.");
    const diagnostico = {
        avisos, ambiguidades: todas.slice(0, 100), revisaoDocumento,
        regioes: mapa.regioes.map(({ id, tipo, ambigua, geometriaCompartilhada }) =>
            ({ id, tipo, ambigua, geometriaCompartilhada })),
        secoes: mapa.secoes.map(({ id, numero, orientacao }) => ({ id, numero, orientacao })),
    };
    return { zip, documento, estilos, partes, caminho, campos, mapa, diagnostico };
}

function opcoesModelo(opcoes) {
    if (opcoes.modo !== "conservador") return opcoes;
    const { config } = opcoes;
    const pagina = { ...config.pagina };
    for (const faixa of ["cabecalho", "rodape"]) {
        if (!pagina[faixa]?.ativo) pagina[faixa] = { ...pagina[faixa], ativo: false };
    }
    if (!Object.keys(pagina.numeracao || {}).length) pagina.numeracao = { ativa: false };
    return { ...opcoes, config: { capa: false, folhaRosto: false, ...config, pagina } };
}

function ajustarFolhas(opcoes, mapa) {
    const existentes = new Set(mapa.regioes.map(r => r.tipo));
    const escolha = opcoes.protecao;
    const manterCapa = existentes.has("capa") && escolha?.novaCapa !== "adicionar";
    const manterFolha = existentes.has("folhaRosto") && escolha?.novaFolhaRosto !== "adicionar";
    if (!opcoes.config) return { ...opcoes, manterCapa };
    const config = { ...opcoes.config };
    if (manterCapa) config.capa = false;
    if (manterFolha) config.folhaRosto = false;
    return { ...opcoes, config };
}

async function editar({ zip, documento, estilos, partes, caminho, campos, mapa }, opcoes, gerar) {
    // O gerador anterior fornece apenas propriedades e folhas novas.
    // Nenhum trecho do original é convertido em texto para a exportação.
    opcoes = ajustarFolhas(opcoes, mapa);
    const protecao = selecionarProtecao(mapa, opcoes.protecao);
    const amostras = opcoes.config ? [] : Object.keys(CATEGORIAS).map(tipo => ({ texto: tipo, tipo }));
    const modelo = await JSZip.loadAsync(await gerar(amostras, opcoes.style, opcoesModelo(opcoes)));
    const docModelo = await lerXml(modelo, PRINCIPAL);
    const estilosModelo = await lerXml(modelo, ESTILOS);
    preparar(documento);
    preparar(estilos);
    const antes = estilos.toString();
    const original = documento.toString();
    aplicarEstilos(documento, estilos, docModelo, estilosModelo, opcoes, campos.bloqueados, protecao.blocos, campos.runsDeCampo);
    if (estilos.toString() !== antes) {
        if (caminho) gravarXml(zip, caminho, estilos);
        else {
            partes.registrar("styles", estilos);
            partes.salvar();
        }
    }
    await mesclarSecoes(zip, documento, modelo, docModelo, opcoes, protecao.secoes);
    if (documento.toString() !== original) gravarXml(zip, PRINCIPAL, documento);
    await validarIntegridade(zip);
    return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

module.exports = { abrir, editar };
