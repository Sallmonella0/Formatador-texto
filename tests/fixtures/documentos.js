const { Document, Packer, Paragraph } = require("docx");

const capa = {
    title: "Ação & educação",
    author: "João da Silva",
    institution: "Instituto de Estudos Fictícios",
};

const citacao = "“" + "palavra ".repeat(40) + "fim”";
const textos = ["1. Introdução", "Texto com acentuação.", citacao];

// Criar documentos de teste em memória, sem arquivos pessoais ou binários no repositório.
function documento(paragrafos, styles) {
    const children = paragrafos.map(p => new Paragraph(p));
    return Packer.toBuffer(new Document({ styles, sections: [{ children }] }));
}

module.exports = { capa, citacao, textos, documento };
