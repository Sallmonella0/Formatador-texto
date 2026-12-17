const { classificarParagrafo, classificarEstilo } = require("./analisarDocx");
const { CATEGORIAS } = require("./formatDocx");
const { W } = require("./xml");

// Ordem das propriedades em CT_PPr e CT_RPr. Inserir sem mover extensões,
// marcas de revisão, numeração, bordas e propriedades de seção existentes.
const ORDEM = {
    pPr: "pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange".split(" "),
    rPr: "rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath rPrChange".split(" "),
    style: ["pPr", "rPr", "tblPr", "trPr", "tcPr"],
};
const ENFASE = new Set(["b", "bCs", "i", "iCs", "strike", "u", "caps", "smallCaps"]);

function filhos(no) {
    return Array.from(no.childNodes).filter(n => n.namespaceURI === W && n.nodeType === 1);
}

function filho(no, nome) {
    return no && filhos(no).find(n => n.localName === nome);
}

function valor(no) {
    return no?.getAttributeNS(W, "val");
}

function inserir(pai, no) {
    const ordem = ORDEM[pai.localName];
    const proximo = ordem ? filhos(pai).find(n => ordem.indexOf(n.localName) > ordem.indexOf(no.localName))
        : pai.firstChild;
    return pai.insertBefore(no, proximo || null);
}

function propriedades(no, nome) {
    return filho(no, nome) || inserir(no, no.ownerDocument.createElementNS(W, "w:" + nome));
}

function indiceEstilos(doc) {
    return new Map(filhos(doc.documentElement).filter(n => n.localName === "style")
        .map(n => [n.getAttributeNS(W, "styleId"), n]));
}

function nomeEstilo(estilo) {
    return valor(filho(estilo, "name"));
}

function conteudo(p) {
    const partes = [];
    function ler(no) {
        for (const n of filhos(no)) {
            if (n.localName === "t") partes.push(n.textContent);
            else if (n.localName === "tab") partes.push("\t");
            else if (["br", "cr"].includes(n.localName)) partes.push("\n");
            else if (!["p", "pPr", "rPr", "del", "moveFrom"].includes(n.localName)) ler(n);
        }
    }
    ler(p);
    return partes.join("");
}

const AJUSTES = {
    rFonts: "fonte", sz: "tamanho", szCs: "tamanho", color: "cor",
    b: "negrito", bCs: "negrito", i: "italico", iCs: "italico", strike: "tachado",
    caps: "capitalizacao", smallCaps: "capitalizacao", u: "sublinhado",
    jc: "alinhamento", widowControl: "orfasViuvas", keepNext: "manterProximo", pageBreakBefore: "quebraAntes",
    ind: { left: "recuoEsquerdo", right: "recuoDireito", firstLine: "primeiraLinha", hanging: "recuoFrances" },
    spacing: { before: "antes", after: "depois", line: "entrelinhas", lineRule: "entrelinhas" },
};
const CONFLITOS = {
    ind: {
        left: ["start", "startChars", "leftChars"], right: ["end", "endChars", "rightChars"],
        firstLine: ["hanging", "hangingChars", "firstLineChars"],
        hanging: ["firstLine", "firstLineChars", "hangingChars"],
    },
    spacing: { before: ["beforeLines", "beforeAutospacing"], after: ["afterLines", "afterAutospacing"] },
    color: { val: ["themeColor", "themeTint", "themeShade"] },
    rFonts: { ascii: ["asciiTheme"], hAnsi: ["hAnsiTheme"], cs: ["cstheme"], eastAsia: ["eastAsiaTheme"] },
};

// No conservador, a presença da chave (inclusive false ou zero) determina a
// intenção. Para recuos e espaçamento isso vale para cada atributo separado.
function mesclar(no, referencia, { ajustes, lista, herda, enfases }) {
    let destino = filho(no, referencia.localName);
    for (const item of filhos(referencia)) {
        const nome = item.localName;
        const regra = AJUSTES[nome];
        if (nome === "pStyle" || (lista && nome === "ind")) continue;
        if (ajustes && typeof regra !== "object" && !Object.hasOwn(ajustes, regra)) continue;
        const antigo = filho(destino, nome);
        if (!antigo && herda) continue;
        if (enfases.has(nome) && ["false", "0", "none"].includes(valor(item))) continue;
        if (antigo && (ENFASE.has(nome) || nome === "pageBreakBefore")) continue;
        if ((nome === "strike" && filho(destino, "dstrike")) ||
            (nome === "caps" && filho(destino, "smallCaps")) ||
            (nome === "smallCaps" && filho(destino, "caps"))) continue;
        const atributos = Array.from(item.attributes).filter(a => !ajustes || typeof regra !== "object" ||
            Object.hasOwn(ajustes, regra[a.localName]));
        if (item.attributes.length && !atributos.length) continue;
        destino ??= propriedades(no, referencia.localName);
        const novo = antigo || propriedades(destino, nome);
        for (const a of atributos) {
            for (const conflito of CONFLITOS[nome]?.[a.localName] || []) novo.removeAttributeNS(W, conflito);
            novo.setAttributeNS(W, a.name, a.value);
        }
        if (!item.hasAttributeNS(W, "val") && antigo) novo.removeAttributeNS(W, "val");
    }
}

// Os índices correspondem à ordem XML inclusive onde a edição é bloqueada.
function* paragrafos(documento) {
    let inicio;
    const todos = Array.from(documento.getElementsByTagNameNS(W, "p"));
    for (const [id, p] of todos.entries()) {
        const marca = filhos(p).find(n => n.localName === "bookmarkStart" && n.getAttributeNS(W, "name") === "_FormareInicio");
        if (marca) inicio = marca.getAttributeNS(W, "id");
        if (inicio !== undefined) {
            if (filhos(p).some(n => n.localName === "bookmarkEnd" && n.getAttributeNS(W, "id") === inicio)) inicio = undefined;
            continue;
        }
        // A geometria da página não representa o espaço disponível na célula.
        // Restringir o perfil ao corpo evita sobrepor texto em tabelas estreitas.
        if (p.parentNode.namespaceURI !== W || p.parentNode.localName !== "body") continue;
        const texto = conteudo(p);
        if (!texto.trim()) continue;
        const pPr = filho(p, "pPr");
        const styleId = valor(filho(pPr, "pStyle"));
        const ambigua = !styleId && !filho(pPr, "outlineLvl") && !filho(pPr, "numPr") &&
            /\p{Lu}/u.test(texto) && texto === texto.toUpperCase();
        yield { p, id, texto, pPr, styleId, ambigua };
    }
}

function ambiguidades(documento) {
    const linhas = [];
    for (const { id, texto, ambigua } of paragrafos(documento)) {
        if (ambigua) linhas.push({ id, texto: texto.slice(0, 160) });
        if (linhas.length === 101) break;
    }
    return linhas;
}

// Nunca alterar uma definição existente. Um estilo do perfil só é inserido
// se o parágrafo não tiver estilo e o ID estiver livre. Nas colisões o
// parágrafo recebe sobreposições locais, sem afetar outras partes do pacote.
function vincular(p, id, originais, modelos, estilos) {
    if (!id) return;
    if (!originais.has(id)) {
        const copia = estilos.importNode(modelos.get(id), true);
        for (const nome of ["next", "basedOn"]) {
            const ref = filho(copia, nome);
            if (ref && valor(ref) !== id && !originais.has(valor(ref))) copia.removeChild(ref);
        }
        estilos.documentElement.appendChild(copia);
        originais.set(id, copia);
    }
    if (originais.get(id).getAttributeNS(W, "type") === "paragraph" &&
        nomeEstilo(originais.get(id))?.toLowerCase() === nomeEstilo(modelos.get(id))?.toLowerCase()) {
        propriedades(propriedades(p, "pPr"), "pStyle").setAttributeNS(W, "w:val", id);
    }
}

function cadeiaDeEstilos(id, estilos) {
    const visitados = new Set();
    const cadeia = [];
    while (id && estilos.has(id) && !visitados.has(id)) {
        visitados.add(id);
        const estilo = estilos.get(id);
        cadeia.push(estilo);
        id = valor(filho(estilo, "basedOn"));
    }
    return cadeia;
}

function aplicarEstilos(documento, estilos, docModelo, estilosModelo, opcoes) {
    const legado = opcoes.config === undefined;
    const originais = indiceEstilos(estilos);
    const existentes = new Set(originais.keys());
    const modelos = indiceEstilos(estilosModelo);
    const amostras = new Map(Array.from(docModelo.getElementsByTagNameNS(W, "p"))
        .map(p => [p.textContent, p]));
    const categorias = Object.entries(CATEGORIAS);
    for (const { p, id, texto, pPr, styleId, ambigua } of paragrafos(documento)) {
        const decisao = ambigua && opcoes.revisao?.[id];
        if (decisao === "original") continue;
        const original = originais.get(styleId);
        const cadeia = cadeiaDeEstilos(styleId, originais);
        const enfases = new Set(cadeia.flatMap(estilo => {
            const rPr = filho(estilo, "rPr");
            return rPr ? filhos(rPr).map(n => n.localName).filter(n => ENFASE.has(n)) : [];
        }));
        const herdada = nome => filho(pPr, nome) || cadeia.map(e => filho(filho(e, "pPr"), nome)).find(Boolean);
        const lista = Boolean(herdada("numPr"));
        const nivel = valor(herdada("outlineLvl"));
        const semantica = classificarEstilo(styleId, nomeEstilo(original)) ||
            categorias.find(([, c]) => c.nivel === Number(nivel))?.[0];
        if (!decisao && opcoes.modo === "academico" && (!semantica || lista)) continue;
        const tipo = categorias.find(([, c]) => c.campo === decisao)?.[0] || semantica ||
            (ambigua ? "PARAGRAFO_NORMAL" : classificarParagrafo(texto, { numbering: lista }));
        const categoria = CATEGORIAS[tipo];
        const ajustes = !decisao && opcoes.modo === "conservador"
            ? opcoes.config?.estilos?.[categoria.campo] || {} : undefined;
        if (ajustes && !Object.keys(ajustes).length) continue;
        const modelo = legado ? amostras.get(tipo) : modelos.get(categoria.id);
        const modeloP = filho(modelo, "pPr");
        const modeloR = filho(legado ? filho(modelo, "r") : modelo, "rPr");
        const alvo = legado ? valor(filho(modeloP, "pStyle")) : categoria.id;
        if (!ajustes && !styleId && !lista) vincular(p, alvo, originais, modelos, estilos);
        const herda = !legado && !existentes.has(alvo) && valor(filho(filho(p, "pPr"), "pStyle")) === alvo;
        const politica = { ajustes, lista, herda, enfases };
        mesclar(p, modeloP, politica);
        for (const r of filhos(p).filter(n => n.localName === "r" && filho(n, "t"))) {
            if (!filho(filho(r, "rPr"), "rStyle")) mesclar(r, modeloR, politica);
        }
    }
}

module.exports = { aplicarEstilos, ambiguidades };
