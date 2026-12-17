const { posix } = require("node:path");
const { ErroPacote } = require("./pacote");
const { lerXml, W, R } = require("./xml");

const TIPOS = "http://schemas.openxmlformats.org/package/2006/content-types";
const RELACOES = "http://schemas.openxmlformats.org/package/2006/relationships";
const PRINCIPAL = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";
const TIPO_RELACOES = "application/vnd.openxmlformats-package.relationships+xml";
const MANIFESTO = "[Content_Types].xml";
const DOCUMENTO = "word/document.xml";

function exigir(condicao) {
    if (!condicao) throw new ErroPacote("O DOCX contém partes, tipos ou relacionamentos inválidos.");
}

function rejeitarAtivos(valor) {
    if (/digital-signature|_xmlsignatures|\.sigs$/iu.test(valor)) {
        throw new ErroPacote("O DOCX é assinado. Modificá-lo invalidaria a assinatura digital.");
    }
    if (/macroEnabled|vbaProject|activeX|oleObject|\/control$|\/aFChunk$|\.docm$|\.xlsm$|\.pptm$/iu.test(valor)) {
        throw new ErroPacote("O DOCX contém macros ou conteúdo ativo incompatível.");
    }
}

function decodificar(caminho) {
    exigir(!/%(?:2f|5c|00)/iu.test(caminho));
    const nome = decodeURIComponent(caminho);
    exigir(!/[\\:?#]/u.test(nome) && !nome.includes("//"));
    return nome;
}

// O destino de uma relação é relativo à parte de origem, nunca a _rels/.
// Só consultamos nomes no pacote em memória, sem resolver URLs nem arquivos.
function destinoInterno(origem, alvo, partes) {
    const caminho = decodificar(alvo.split("#", 1)[0]);
    const base = caminho.startsWith("/") ? "" : posix.dirname(origem);
    const destino = caminho ? posix.join(base, caminho.replace(/^\//u, "")) : origem;
    exigir(!destino.startsWith("../") && partes.has(destino) && destino !== MANIFESTO);
    return destino;
}

function elementos(raiz, namespace, local) {
    exigir(raiz.namespaceURI === namespace && raiz.localName === local);
    const filhos = Array.from(raiz.childNodes).filter(no => no.nodeType === 1);
    exigir(filhos.every(no => no.namespaceURI === namespace));
    return filhos;
}

async function tiposConteudo(zip, partes) {
    const tipos = (await lerXml(zip, MANIFESTO)).documentElement;
    const padrao = new Map(), especifico = new Map();
    for (const no of elementos(tipos, TIPOS, "Types")) {
        const tipo = no.getAttribute("ContentType").toLowerCase();
        rejeitarAtivos(tipo);
        exigir(tipo.includes("/"));
        if (no.localName === "Default") {
            const extensao = no.getAttribute("Extension").toLowerCase();
            exigir(extensao && !padrao.has(extensao));
            padrao.set(extensao, tipo);
        } else {
            const nome = decodificar(no.getAttribute("PartName"));
            exigir(no.localName === "Override" && nome.startsWith("/") && partes.has(nome.slice(1)));
            exigir(!especifico.has(nome.slice(1)));
            especifico.set(nome.slice(1), tipo);
        }
    }
    const tiposPorParte = new Map();
    for (const nome of partes.keys()) {
        if (nome === MANIFESTO) continue;
        const tipo = especifico.get(nome) ?? padrao.get(nome.split(".").at(-1).toLowerCase());
        exigir(tipo && (nome.endsWith(".rels") === (tipo === TIPO_RELACOES)));
        tiposPorParte.set(nome, tipo);
    }
    exigir(tiposPorParte.get(DOCUMENTO) === PRINCIPAL);
    return tiposPorParte;
}

async function lerRelacoes(zip, partes, avisos) {
    const relacoes = new Map();
    for (const [nome, arquivo] of partes) {
        if (!nome.endsWith(".rels")) continue;
        const segmentos = nome.split("/");
        exigir(segmentos.at(-2) === "_rels");
        const origem = nome === "_rels/.rels" ? "" :
            [...segmentos.slice(0, -2), segmentos.at(-1).slice(0, -5)].join("/");
        exigir((!origem || partes.has(origem)) && !relacoes.has(origem));
        const raiz = (await lerXml(zip, arquivo)).documentElement;
        const ids = new Map();
        relacoes.set(origem, ids);
        for (const no of elementos(raiz, RELACOES, "Relationships")) {
            const id = no.getAttribute("Id"), tipo = no.getAttribute("Type");
            const alvo = no.getAttribute("Target"), modo = no.getAttribute("TargetMode");
            exigir(no.localName === "Relationship" && id && !ids.has(id) && tipo && alvo);
            rejeitarAtivos(tipo);
            if (modo === "External") {
                if (tipo !== R + "/hyperlink" || !/^(?:https?:\/\/|mailto:|tel:)/iu.test(alvo)) {
                    throw new ErroPacote("O DOCX depende de um recurso externo incompatível.");
                }
                avisos.add("Os links externos serão preservados sem acessar os destinos.");
            } else {
                exigir(!modo || modo === "Internal");
                const destino = destinoInterno(origem, alvo, partes);
                exigir(!destino.endsWith(".rels"));
                if (tipo === R + "/officeDocument") exigir(!origem && destino === DOCUMENTO);
            }
            ids.set(id, tipo);
        }
    }
    exigir([...relacoes.get("")?.values() ?? []].filter(t => t === R + "/officeDocument").length === 1);
    return relacoes;
}

function verificarXml(doc, ids, avisos) {
    const campos = [];
    for (const no of Array.from(doc.getElementsByTagName("*"))) {
        for (const atributo of Array.from(no.attributes)) {
            if (atributo.namespaceURI === R && atributo.value) {
                exigir(ids?.has(atributo.value));
                if (ids.get(atributo.value) === R + "/hyperlink") {
                    exigir(["hyperlink", "hlinkClick", "hlinkHover", "hlinkMouseOver"].includes(no.localName));
                }
            }
        }
        if (no.namespaceURI === "http://www.w3.org/2000/svg") {
            if (["script", "foreignObject"].includes(no.localName) || Array.from(no.attributes).some(a =>
                /^on/iu.test(a.localName) || (a.localName === "href" && !a.value.startsWith("#")))) {
                throw new ErroPacote("A imagem contém conteúdo ativo ou dependência externa incompatível.");
            }
        }
        if (no.namespaceURI !== W) continue;
        if (no.localName === "altChunk" || no.localName === "control") {
            throw new ErroPacote("O DOCX contém um objeto ativo incompatível.");
        }
        if (no.localName === "fldSimple") campos.push("\n", no.getAttributeNS(W, "instr"), "\n");
        if (no.localName === "instrText") campos.push(no.textContent);
        if (no.localName === "fldChar") campos.push("\n");
        if (["ins", "del", "comment", "moveFrom", "moveTo"].includes(no.localName)) {
            avisos.add("Comentários e revisões preservados podem identificar autores.");
        }
    }
    // Uma única instrução de campo pode estar repartida entre vários runs.
    if (/^\s*(?:DDEAUTO|DDE|INCLUDETEXT|INCLUDEPICTURE|LINK|DATABASE|MACROBUTTON)\b/imu.test(campos.join(""))) {
        throw new ErroPacote("O documento contém um campo ativo ou uma dependência externa incompatível.");
    }
}

async function validarIntegridade(zip) {
    const avisos = new Set(), partes = new Map();
    for (const [arquivo, item] of Object.entries(zip.files)) {
        if (item.dir) continue;
        const nome = decodificar(arquivo);
        exigir(!partes.has(nome) && !nome.startsWith("/") && posix.normalize(nome) === nome);
        rejeitarAtivos(nome);
        partes.set(nome, arquivo);
    }
    const tipos = await tiposConteudo(zip, partes);
    const relacoes = await lerRelacoes(zip, partes, avisos);
    for (const [nome, tipo] of tipos) {
        if (tipo === TIPO_RELACOES) continue;
        if (nome.endsWith(".xml") || tipo.endsWith("+xml") || tipo.endsWith("/xml")) {
            const doc = await lerXml(zip, partes.get(nome));
            if (nome === DOCUMENTO) {
                exigir(doc.documentElement.namespaceURI === W && doc.documentElement.localName === "document");
                exigir(doc.getElementsByTagNameNS(W, "body").length === 1);
            }
            verificarXml(doc, relacoes.get(nome), avisos);
        }
    }
    return [...avisos];
}

module.exports = { validarIntegridade };
