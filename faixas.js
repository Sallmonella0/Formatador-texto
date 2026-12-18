const path = require("node:path").posix;
const { W, R, lerXml, gravarXml, definirAtributo } = require("./xml");
const { secoesFisicas } = require("./estruturaOOXML");

const RELS = "word/_rels/document.xml.rels";
const TIPOS = "[Content_Types].xml";
const ORDEM = ("headerReference footerReference footnotePr endnotePr type pgSz pgMar paperSrc pgBorders " +
    "lnNumType pgNumType cols formProt vAlign noEndnote titlePg textDirection bidi rtlGutter docGrid " +
    "printerSettings sectPrChange").split(" ");

function filhos(no, nome) {
    return Array.from(no.childNodes).filter(n => n.namespaceURI === W && n.localName === nome);
}

function filho(no, nome) {
    return filhos(no, nome)[0];
}

function inserir(secao, no) {
    const posicao = ORDEM.indexOf(no.localName);
    const proximo = Array.from(secao.childNodes).find(n =>
        n.namespaceURI === W && ORDEM.indexOf(n.localName) > posicao);
    secao.insertBefore(no, proximo || null);
}

function aplicarPagina(secao, padrao, primeira, ocultar, opcoes, mista) {
    const pagina = opcoes.config?.pagina || {};
    const parcial = opcoes.modo === "conservador";
    const margens = { top: "superior", bottom: "inferior", left: "esquerda", right: "direita" };
    const editar = {
        pgSz: (!mista || pagina.orientacao) && (!parcial || pagina.orientacao || pagina.formato ||
            pagina.largura || pagina.altura),
        pgMar: !parcial || Object.keys(pagina.margens || {}).length || pagina.cabecalho?.distancia !== undefined ||
            pagina.rodape?.distancia !== undefined,
        pgNumType: !parcial || pagina.numeracao,
        type: true,
        titlePg: ocultar,
    };
    for (const nome of ["type", "pgSz", "pgMar", "pgNumType", "titlePg"]) {
        const fonte = filho(padrao, nome);
        const atual = filho(secao, nome);
        if (!fonte || !editar[nome] || (nome === "type" && (!primeira || atual)) ||
            (nome === "titlePg" && !ocultar)) continue;

        if (!atual) {
            const novo = secao.ownerDocument.importNode(fonte, true);
            if (!primeira && nome === "pgNumType") novo.removeAttributeNS(W, "start");
            inserir(secao, novo);
            continue;
        }
        if (nome === "titlePg") atual.removeAttributeNS(W, "val");
        for (const atributo of Array.from(fonte.attributes)) {
            // Manter medianiz e reinícios explícitos das seções subsequentes.
            if (atributo.localName === "gutter" || (!primeira && atributo.localName === "start")) continue;
            if (parcial && nome === "pgMar") {
                const lado = atributo.localName;
                const valor = lado === "header" ? pagina.cabecalho?.distancia :
                    lado === "footer" ? pagina.rodape?.distancia : pagina.margens?.[margens[lado]];
                if (valor === undefined) continue;
            }
            definirAtributo(atual, W, atributo.name, atributo.value);
        }
    }
}

function relacoes(doc) {
    const nos = doc.getElementsByTagNameNS(doc.documentElement.namespaceURI, "Relationship");
    return new Map(Array.from(nos, no => [no.getAttribute("Id"), no]));
}

function destino(rel, tipo) {
    if (!rel || rel.getAttribute("Type") !== R + "/" + tipo || rel.getAttribute("TargetMode") === "External") {
        throw new Error("Referência de seção inválida");
    }
    return path.resolve("/word", decodeURIComponent(rel.getAttribute("Target").split("#")[0])).slice(1);
}

async function abrirPartes(zip) {
    const tipos = await lerXml(zip, TIPOS);
    const rels = zip.file(RELS) ? await lerXml(zip, RELS) : tipos.implementation.createDocument(
        "http://schemas.openxmlformats.org/package/2006/relationships", "Relationships", null);
    const ids = relacoes(rels);
    const ocupados = new Set(Object.keys(zip.files).map(nome => nome.toLowerCase()));
    let indice = 0;
    function registrar(tipo, xml, diretorio = "word") {
        let id, nome;
        do {
            indice++;
            id = "rIdFormare" + indice;
            nome = path.join(diretorio, tipo + indice + ".xml");
        } while (ids.has(id) || ocupados.has(nome.toLowerCase()));
        const rel = rels.createElementNS(rels.documentElement.namespaceURI, "Relationship");
        rel.setAttribute("Id", id);
        rel.setAttribute("Type", R + "/" + tipo);
        rel.setAttribute("Target", encodeURI(path.relative("word", nome)));
        rels.documentElement.appendChild(rel);
        ids.set(id, rel);
        const item = tipos.createElementNS(tipos.documentElement.namespaceURI, "Override");
        item.setAttribute("PartName", "/" + encodeURI(nome));
        item.setAttribute("ContentType", "application/vnd.openxmlformats-officedocument.wordprocessingml." + tipo + "+xml");
        tipos.documentElement.appendChild(item);
        gravarXml(zip, nome, xml);
        return id;
    }
    function salvar() {
        if (indice) {
            gravarXml(zip, RELS, rels);
            gravarXml(zip, TIPOS, tipos);
        }
    }
    return { ids, registrar, salvar };
}

function ativo(no) {
    return no && !["0", "false", "off"].includes(no.getAttributeNS(W, "val"));
}

async function configurar(zip, modelo, partes, editar) {
    const rel = Array.from(partes.ids.values()).find(r => r.getAttribute("Type") === R + "/settings");
    const padrao = await lerXml(modelo, "word/settings.xml");
    const espelhar = editar && filho(padrao.documentElement, "mirrorMargins");
    if (!rel) {
        if (espelhar) partes.registrar("settings", padrao);
        return false;
    }
    const nome = destino(rel, "settings");
    const doc = await lerXml(zip, nome);
    const raiz = doc.documentElement;
    if (!editar) return ativo(filho(raiz, "evenAndOddHeaders"));
    const atual = filho(raiz, "mirrorMargins");
    if (espelhar && !atual) {
        const anteriores = ("writeProtection view zoom removePersonalInformation removeDateAndTime doNotDisplayPageBoundaries " +
            "displayBackgroundShape printPostScriptOverText printFractionalCharacterWidth printFormsData embedTrueTypeFonts " +
            "embedSystemFonts saveSubsetFonts saveFormsData").split(" ");
        const proximo = Array.from(raiz.childNodes).find(n => n.namespaceURI === W && !anteriores.includes(n.localName));
        raiz.insertBefore(doc.importNode(espelhar, true), proximo || null);
    } else if (atual && !espelhar) raiz.removeChild(atual);
    else if (atual) atual.removeAttributeNS(W, "val");
    if (atual || espelhar) gravarXml(zip, nome, doc);
    return ativo(filho(raiz, "evenAndOddHeaders"));
}

function temPagina(no) {
    const simples = Array.from(no.getElementsByTagNameNS(W, "fldSimple"));
    const campos = Array.from(no.getElementsByTagNameNS(W, "*"))
        .filter(n => n.localName === "instrText" || n.localName === "fldChar")
        .map(n => n.localName === "fldChar" ? "\n" : n.textContent);
    return /^\s*PAGE\b/imu.test(campos.join("")) ||
        simples.some(n => /^\s*PAGE\b/iu.test(n.getAttributeNS(W, "instr")));
}

const FAIXAS = ["header", "footer"];

function referencia(secao, tipo, variante) {
    return filhos(secao, tipo + "Reference").find(n => n.getAttributeNS(W, "type") === variante);
}

function vincular(secao, tipo, variante, id) {
    const ref = secao.ownerDocument.createElementNS(W, "w:" + tipo + "Reference");
    ref.setAttributeNS(W, "w:type", variante);
    definirAtributo(ref, R, "r:id", id);
    inserir(secao, ref);
}

function marcarFolhas(documento, primeiro, ultimo) {
    const ids = new Set(Array.from(documento.getElementsByTagNameNS(W, "bookmarkStart"), n => n.getAttributeNS(W, "id")));
    let id = 0;
    while (ids.has(String(id))) id++;
    const inicio = documento.createElementNS(W, "w:bookmarkStart");
    inicio.setAttributeNS(W, "w:name", "_FormareInicio");
    inicio.setAttributeNS(W, "w:id", String(id));
    primeiro.insertBefore(inicio, filho(primeiro, "r") || null);
    const fim = documento.createElementNS(W, "w:bookmarkEnd");
    fim.setAttributeNS(W, "w:id", String(id));
    ultimo.appendChild(fim);
}

// Uma seção protegida pode herdar faixas da anterior ou apontar para a mesma parte.
function faixasProtegidas(secoes, partes, protegidas) {
    const bloqueios = new Map();
    const caminhos = new Set();
    for (const tipo of FAIXAS) {
        for (const variante of ["default", "even", "first"]) {
            let heranca = false;
            for (let i = secoes.length - 1; i >= 0; i--) {
                heranca ||= protegidas.has("secao-" + i);
                if (!heranca) continue;
                const secao = secoes[i];
                if (!bloqueios.has(secao)) bloqueios.set(secao, new Set());
                bloqueios.get(secao).add(tipo + variante);
                const ref = referencia(secao, tipo, variante);
                if (ref) {
                    caminhos.add(destino(partes.ids.get(ref.getAttributeNS(R, "id")), tipo));
                    heranca = false;
                }
            }
        }
    }
    return { bloqueios, caminhos };
}

async function mesclarSecoes(zip, documento, modelo, docModelo, opcoes = {}, protegidas = new Set()) {
    if (opcoes.modo === "conservador" && !opcoes.config?.capa && !opcoes.config?.folhaRosto &&
        !Object.keys(opcoes.config?.pagina || {}).length) return;
    const partes = await abrirPartes(zip);
    const pares = await configurar(zip, modelo, partes,
        !protegidas.size && (opcoes.modo !== "conservador" || opcoes.config?.pagina?.espelhadas !== undefined));
    const relModelo = relacoes(await lerXml(modelo, RELS));
    const corpo = filho(documento.documentElement, "body");
    const origem = filho(docModelo.documentElement, "body");
    const padrao = filho(origem, "sectPr");
    if (!filho(corpo, "sectPr")) corpo.appendChild(documento.createElementNS(W, "w:sectPr"));
    const secoes = secoesFisicas(corpo).map(s => s.propriedades);
    const faixas = faixasProtegidas(secoes, partes, protegidas);

    // Partes compartilhadas por várias seções devem receber cada acréscimo uma única vez.
    const originais = new Map();
    for (const secao of secoes) {
        for (const tipo of FAIXAS) {
            for (const ref of filhos(secao, tipo + "Reference")) {
                const nome = destino(partes.ids.get(ref.getAttributeNS(R, "id")), tipo);
                if (!originais.has(nome)) originais.set(nome, await lerXml(zip, nome));
            }
        }
    }
    const numerado = Array.from(originais.values()).some(temPagina);
    const ocultar = !numerado && ativo(filho(padrao, "titlePg"));
    const alterados = new Set();
    const mista = new Set(secoes.map(s => filho(s, "pgSz")?.getAttributeNS(W, "orient") || "portrait")).size > 1;
    const anteriores = Array.from(corpo.getElementsByTagNameNS(W, "bookmarkStart"))
        .find(n => n.getAttributeNS(W, "name") === "_FormareInicio");
    let corpoInicial = 0;
    if (anteriores) {
        const fim = Array.from(corpo.getElementsByTagNameNS(W, "bookmarkEnd"))
            .find(n => n.getAttributeNS(W, "id") === anteriores.getAttributeNS(W, "id"));
        corpoInicial = secoes.findIndex(s => s.parentNode.parentNode === fim?.parentNode) + 1;
    }
    for (const [i, secao] of secoes.entries()) {
        if (i < corpoInicial || protegidas.has("secao-" + i)) continue;
        const primeira = i === corpoInicial;
        const diferenciada = ativo(filho(secao, "titlePg"));
        const bloqueios = faixas.bloqueios.get(secao);
        const ocultarAqui = primeira && ocultar && !bloqueios;
        aplicarPagina(secao, padrao, primeira, ocultarAqui, opcoes, mista);
        const primeiraFaixa = primeira || protegidas.has("secao-" + (i - 1));
        const variantes = ["default"];
        if (pares) variantes.push("even");
        if (diferenciada || ocultarAqui) variantes.unshift("first");

        for (const tipo of FAIXAS) {
            for (const variante of variantes) {
                if (bloqueios?.has(tipo + variante)) continue;
                const atual = referencia(secao, tipo, variante);
                if (!primeiraFaixa && !atual && variante !== "first") continue; // herda da seção anterior
                const semNumero = variante === "first" && ocultarAqui;
                const fonte = referencia(padrao, tipo, semNumero ? "first" : "default");
                const comum = referencia(secao, tipo, "default");
                if (semNumero && !diferenciada && !atual && comum) {
                    // Ativar titlePg não deve ocultar o cabeçalho/rodapé preexistente.
                    const nome = destino(partes.ids.get(comum.getAttributeNS(R, "id")), tipo);
                    const campo = referencia(padrao, tipo, "default");
                    if (!campo || !temPagina(await lerXml(modelo, destino(relModelo.get(campo.getAttributeNS(R, "id")), tipo)))) {
                        vincular(secao, tipo, variante, comum.getAttributeNS(R, "id"));
                        continue;
                    }
                    const copia = originais.get(nome).cloneNode(true);
                    if (fonte) {
                        const trecho = await lerXml(modelo, destino(relModelo.get(fonte.getAttributeNS(R, "id")), tipo));
                        for (const p of filhos(trecho.documentElement, "p")) {
                            if (p.textContent.trim()) copia.documentElement.appendChild(copia.importNode(p, true));
                        }
                    }
                    const id = partes.registrar(tipo, copia, path.dirname(nome));
                    const rels = path.join(path.dirname(nome), "_rels", path.basename(nome) + ".rels");
                    if (zip.file(rels)) {
                        const novo = destino(partes.ids.get(id), tipo);
                        const caminho = path.join(path.dirname(novo), "_rels", path.basename(novo) + ".rels");
                        zip.file(caminho, await zip.file(rels).async("nodebuffer"), { createFolders: false });
                    }
                    vincular(secao, tipo, variante, id);
                    continue;
                }
                if (!fonte) continue;
                const trecho = await lerXml(modelo, destino(relModelo.get(fonte.getAttributeNS(R, "id")), tipo));
                if (numerado) {
                    for (const p of filhos(trecho.documentElement, "p")) {
                        if (temPagina(p)) trecho.documentElement.removeChild(p);
                    }
                    if (!filho(trecho.documentElement, "p")) continue;
                }
                if (!atual) {
                    vincular(secao, tipo, variante, partes.registrar(tipo, trecho));
                    continue;
                }
                const nome = destino(partes.ids.get(atual.getAttributeNS(R, "id")), tipo);
                if (alterados.has(nome) || faixas.caminhos.has(nome)) continue;
                const doc = originais.get(nome);
                for (const p of filhos(trecho.documentElement, "p")) {
                    if (!p.textContent.trim() || filhos(doc.documentElement, "p").some(n =>
                        n.textContent === p.textContent && temPagina(n) === temPagina(p))) continue;
                    doc.documentElement.appendChild(doc.importNode(p, true));
                    alterados.add(nome);
                }
                if (alterados.has(nome)) gravarXml(zip, nome, doc);
            }
        }
    }

    // Importar somente as folhas iniciais, sem copiar os parágrafos do corpo do modelo.
    const inicio = corpo.firstChild;
    const blocos = filhos(origem, "p");
    const fim = corpoInicial || opcoes.manterCapa ? -1 : blocos.findLastIndex(p => filho(p, "pPr") && filho(filho(p, "pPr"), "sectPr"));
    for (const bloco of blocos.slice(0, fim + 1)) {
        const novo = documento.importNode(bloco, true);
        for (const secao of Array.from(novo.getElementsByTagNameNS(W, "sectPr"))) {
            for (const tipo of FAIXAS) {
                for (const ref of filhos(secao, tipo + "Reference")) {
                    const xml = await lerXml(modelo, destino(relModelo.get(ref.getAttributeNS(R, "id")), tipo));
                    const id = partes.registrar(tipo, xml);
                    definirAtributo(ref, R, "r:id", id);
                    if (pares && ref.getAttributeNS(W, "type") === "default") vincular(secao, tipo, "even", id);
                }
            }
        }
        corpo.insertBefore(novo, inicio);
    }
    if (fim >= 0) marcarFolhas(documento, corpo.firstChild, inicio.previousSibling);
    partes.salvar();
}

module.exports = { mesclarSecoes, abrirPartes, destino };
