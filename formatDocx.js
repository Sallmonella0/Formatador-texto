const {
    AlignmentType, Document, Footer, Header, HeadingLevel, NumberFormat,
    Packer, PageNumber, Paragraph, SectionType, Tab, TextRun,
} = require("docx");

// Margens em twips, tamanhos em meios pontos e entrelinhas em múltiplos de 240.
const MARGENS_UNIFORMES = { top: 1440, right: 1440, bottom: 1440, left: 1440 };
const ESTILOS = {
    abnt: {
        font: "Times New Roman", size: 24, line: 360,
        margin: { top: 1701, right: 1134, bottom: 1134, left: 1701 },
        citacao: { size: 20, line: 240, left: 2268 },
    },
    apa: {
        font: "Arial", size: 22, line: 480, margin: MARGENS_UNIFORMES,
        citacao: { size: 22, line: 480, left: 720 },
    },
    custom: {
        font: "Calibri", size: 26, line: 480, margin: MARGENS_UNIFORMES,
        citacao: { size: 26, line: 480, left: 720 },
    },
};

function criarTrechos(texto, fonte) {
    return texto.split(/(\n|\t)/).map(parte => {
        if (parte === "\n") return new TextRun({ ...fonte, break: 1 });
        if (parte === "\t") return new TextRun({ ...fonte, children: [new Tab()] });
        return new TextRun({ ...fonte, text: parte });
    });
}

function criarParagrafo({ texto, tipo }, estilo) {
    const titulo = tipo === "TITULO_SECCAO" || tipo === "SUBTITULO";
    const citacao = tipo === "CITACAO_LONGA";
    const { size, line } = citacao ? estilo.citacao : estilo;
    const spacing = { line };
    if (titulo && estilo === ESTILOS.abnt) {
        spacing.before = 240;
        spacing.after = 120;
    }
    const opcoes = {
        spacing,
        indent: { firstLine: titulo || citacao ? 0 : 720, left: citacao ? estilo.citacao.left : 0 },
        children: criarTrechos(texto, { font: estilo.font, size, bold: titulo, color: "000000" }),
    };
    if (titulo) {
        opcoes.heading = tipo === "SUBTITULO" ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_1;
    }
    if (citacao) opcoes.style = "Quote";
    return new Paragraph(opcoes);
}

function criarCapa({ institution = "", title = "", author = "" }, { font, size, line }) {
    return [institution, title, author].map((text, indice) => new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { line, before: indice === 0 ? 0 : 720 },
        children: [new TextRun({
            text, font, size: indice === 1 ? size + 2 : size, bold: indice !== 2,
        })],
    }));
}

async function formatDocx(estruturaDoTexto, styleKey, info = {}) {
    const estilo = ESTILOS[styleKey] ?? ESTILOS.abnt;
    const { margin, font } = estilo;
    const header = new Header({
        children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({
                text: estilo === ESTILOS.abnt ? "" : (info.author || ""), font, italics: true, size: 20,
            })],
        })],
    });
    const footer = new Footer({
        children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], font, size: 20 })],
        })],
    });

    const doc = new Document({
        styles: { paragraphStyles: [{ id: "Quote", name: "Quote", basedOn: "Normal" }] },
        sections: [
            {
                properties: { page: { margin } },
                headers: { default: header },
                footers: { default: new Footer({ children: [] }) },
                children: criarCapa(info, estilo),
            },
            {
                properties: {
                    type: SectionType.NEXT_PAGE,
                    page: { margin, pageNumbers: { start: 2, formatType: NumberFormat.DECIMAL } },
                },
                headers: { default: header },
                footers: { default: footer },
                children: estruturaDoTexto.map(item => criarParagrafo(item, estilo)),
            },
        ],
    });
    return Packer.toBuffer(doc);
}

module.exports = { formatDocx };
