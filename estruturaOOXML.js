const { W } = require("./xml");

function filhos(no) {
    return Array.from(no.childNodes).filter(n => n.namespaceURI === W && n.nodeType === 1);
}

function filho(no, nome) {
    return no && filhos(no).find(n => n.localName === nome);
}

function valor(no, atributo = "val") {
    return no?.getAttributeNS(W, atributo);
}

function ativo(no) {
    return Boolean(no) && !["0", "false", "off"].includes(valor(no));
}

function normalizar(texto = "") {
    return texto.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
}

function indiceEstilos(doc) {
    return new Map(doc ? filhos(doc.documentElement).filter(n => n.localName === "style")
        .map(n => [valor(n, "styleId"), n]) : []);
}

function nomeEstilo(estilo) {
    return valor(filho(estilo, "name"));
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

function fimDeSecao(bloco) {
    return bloco.localName === "p" ? filho(filho(bloco, "pPr"), "sectPr") : undefined;
}

function secoesFisicas(corpo) {
    const secoes = [];
    let blocos = [];
    for (const bloco of filhos(corpo)) {
        if (bloco.localName === "sectPr") continue;
        blocos.push(bloco);
        const propriedades = fimDeSecao(bloco);
        if (!propriedades) continue;
        secoes.push({ propriedades, blocos });
        blocos = [];
    }
    secoes.push({ propriedades: filho(corpo, "sectPr"), blocos });
    return secoes;
}

function tipoControle(no) {
    const props = filho(no, "sdtPr");
    const objeto = filho(props, "docPartObj");
    return normalizar(valor(filho(objeto, "docPartGallery")));
}

module.exports = {
    filhos, filho, valor, ativo, normalizar, indiceEstilos, nomeEstilo, cadeiaDeEstilos, conteudo,
    fimDeSecao, secoesFisicas, tipoControle,
};
