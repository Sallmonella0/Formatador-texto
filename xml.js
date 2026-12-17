const { SaxesParser } = require("saxes");
const { DOMParser, XMLSerializer } = require("@xmldom/xmldom");

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

function invalido() {
    throw new Error("XML inválido ou incompatível.");
}

// O DOM admite recuperação de erros. Exigir XML bem formado antes da edição,
// sem resolver DTD, entidades externas ou prefixos não declarados.
async function lerXml(zip, nome) {
    const bytes = await zip.file(nome).async("nodebuffer");
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    let nivel = 0;
    const parser = new SaxesParser({ xmlns: true });
    parser.on("doctype", invalido);
    parser.on("xmldecl", ({ encoding }) => {
        if (encoding && !/^utf-?8$/iu.test(encoding)) invalido();
    });
    parser.on("opentag", () => { if (++nivel > 256) invalido(); });
    parser.on("closetag", () => { nivel--; });
    parser.write(xml).close();
    return new DOMParser({ errorHandler: invalido }).parseFromString(xml, "application/xml");
}

function gravarXml(zip, nome, doc) {
    zip.file(nome, new XMLSerializer().serializeToString(doc), { createFolders: false });
}

module.exports = { lerXml, gravarXml, W, R };
