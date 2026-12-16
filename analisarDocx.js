const mammoth = require("mammoth");

const SECOES = /^(resumo|abstract|introdução|metodologia|resultados|discussão|conclusão|considerações finais|referências(?: bibliográficas)?)$/iu;

function classificarParagrafo(texto, { styleId, styleName } = {}) {
    // O Word pode usar um identificador em inglês e um nome localizado.
    for (const nome of [styleId, styleName]) {
        if (!nome) continue;
        const estilo = nome.toLowerCase().normalize("NFD").replace(/[\p{M}\s_-]/gu, "");
        if (/^(quote|intensequote|blockquote|citacao|citacaolonga|citacaointensa)$/.test(estilo)) {
            return "CITACAO_LONGA";
        }
        if (/^(heading|titulo|title)1?$/.test(estilo)) return "TITULO_SECCAO";
        if (/^((heading|titulo|title)[2-9]|subtitulo|subtitle)$/.test(estilo)) return "SUBTITULO";
    }

    // A normalização serve apenas para identificar o tipo. O texto de saída é o original.
    const linha = texto.trim();
    if (/^["“«].+["”»]$/su.test(linha) &&
        (linha.split("\n").length > 3 || linha.split(/\s+/u).length >= 40)) {
        return "CITACAO_LONGA";
    }
    if (!linha || linha.length > 120 || /[.!?;]$/u.test(linha) || linha.includes("\n")) {
        return "PARAGRAFO_NORMAL";
    }
    if (/^\d+(?:\.\d+)+\.?\s+\p{L}/u.test(linha)) return "SUBTITULO";
    const numerado = /^\d{1,2}\.?\s+\p{L}/u.test(linha);
    const maiusculas = /\p{Lu}/u.test(linha) && linha === linha.toUpperCase();
    return numerado || maiusculas || SECOES.test(linha) ? "TITULO_SECCAO" : "PARAGRAFO_NORMAL";
}

function lerTexto(elemento) {
    if (elemento.type === "text") return elemento.value;
    if (elemento.type === "tab") return "\t";
    if (elemento.type === "break") return "\n";
    return (elemento.children || []).map(lerTexto).join("");
}

async function analisarDocx(buffer) {
    const paragrafos = [];
    // extractRawText perde os estilos e não distingue quebras de linha de parágrafos.
    await mammoth.convertToHtml({ buffer }, {
        externalFileAccess: false,
        includeEmbeddedStyleMap: false,
        transformDocument(documento) {
            for (const p of mammoth.transforms.getDescendantsOfType(documento, "paragraph")) {
                const texto = lerTexto(p);
                paragrafos.push({ texto, tipo: classificarParagrafo(texto, p) });
            }
            // Já lemos o texto. Não renderizar HTML, imagens ou links do documento.
            return { ...documento, children: [] };
        },
    });
    return paragrafos;
}

module.exports = { analisarDocx, classificarParagrafo };
