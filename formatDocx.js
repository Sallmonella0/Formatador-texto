const {
    AlignmentType, Document, Footer, Header, HeadingLevel, LineRuleType, NumberFormat,
    Packer, PageNumber, Paragraph, SectionType, Tab, TextRun, UnderlineType,
} = require("docx");
const { resolverConfiguracao } = require("./public/configuracao");
const { cmParaTwips, ptParaTwips, ptParaMeiosPontos, fatorParaEntrelinhas } = require("./unidades");
const { criarSecoes, aplicarMargensEspelhadas } = require("./secoesDocx");

// Margens em twips, tamanhos em meios pontos e entrelinhas em múltiplos de 240.
const MARGENS_UNIFORMES = { top: 1440, right: 1440, bottom: 1440, left: 1440 };
const ESTILOS_LEGADOS = {
    abnt: {
        font: "Times New Roman", size: 24, line: 360,
        margin: { top: 1701, right: 1134, bottom: 1134, left: 1701 },
        citacao: { size: 20, line: 240, left: 2268 },
        espacoTitulo: { before: 240, after: 120 },
        autorNoCabecalho: false,
    },
    apa: {
        font: "Arial", size: 22, line: 480, margin: MARGENS_UNIFORMES,
        citacao: { size: 22, line: 480, left: 720 },
        autorNoCabecalho: true,
    },
    custom: {
        font: "Calibri", size: 26, line: 480, margin: MARGENS_UNIFORMES,
        citacao: { size: 26, line: 480, left: 720 },
        autorNoCabecalho: true,
    },
};

const CATEGORIAS = {
    PARAGRAFO_NORMAL: { campo: "corpo", id: "FormareCorpo", nome: "Corpo FORMARE" },
    TITULO_DOCUMENTO: { campo: "titulo", id: "Title", nome: "Title", nativo: "title" },
    SUBTITULO_DOCUMENTO: { campo: "subtitulo", id: "Subtitle", nome: "Subtitle" },
    TITULO_SECCAO: { campo: "nivel1", id: HeadingLevel.HEADING_1, nome: "Heading 1", nativo: "heading1", nivel: 0 },
    SUBTITULO: { campo: "nivel2", id: HeadingLevel.HEADING_2, nome: "Heading 2", nativo: "heading2", nivel: 1 },
    TITULO_NIVEL_3: { campo: "nivel3", id: HeadingLevel.HEADING_3, nome: "Heading 3", nativo: "heading3", nivel: 2 },
    TITULO_NIVEL_4: { campo: "nivel4", id: HeadingLevel.HEADING_4, nome: "Heading 4", nativo: "heading4", nivel: 3 },
    TITULO_NIVEL_5: { campo: "nivel5", id: HeadingLevel.HEADING_5, nome: "Heading 5", nativo: "heading5", nivel: 4 },
    CITACAO_LONGA: { campo: "citacao", id: "Quote", nome: "Quote" },
    REFERENCIA: { campo: "referencias", id: "Bibliography", nome: "Bibliography" },
    LEGENDA: { campo: "legendas", id: "Caption", nome: "Caption" },
    NOTA: { campo: "notas", id: "FootnoteText", nome: "footnote text", nativo: "footnoteText" },
};

const ALINHAMENTOS = {
    esquerda: AlignmentType.LEFT,
    centro: AlignmentType.CENTER,
    direita: AlignmentType.RIGHT,
    justificado: AlignmentType.JUSTIFIED,
};

function categoria(tipo) {
    return Object.hasOwn(CATEGORIAS, tipo) ? CATEGORIAS[tipo] : CATEGORIAS.PARAGRAFO_NORMAL;
}

function criarTrechos(texto, fonte) {
    return texto.split(/(\n|\t)/).map(parte => {
        if (parte === "\n") return new TextRun({ ...fonte, break: 1 });
        if (parte === "\t") return new TextRun({ ...fonte, children: [new Tab()] });
        return new TextRun({ ...fonte, text: parte });
    });
}

function criarParagrafoLegado({ texto, tipo }, estilo) {
    const { nivel, id } = categoria(tipo);
    const titulo = nivel !== undefined || tipo === "TITULO_DOCUMENTO" || tipo === "SUBTITULO_DOCUMENTO";
    const citacao = tipo === "CITACAO_LONGA";
    const { size, line } = citacao ? estilo.citacao : estilo;
    const opcoes = {
        spacing: { line, ...(titulo ? estilo.espacoTitulo : undefined) },
        indent: { firstLine: titulo || citacao ? 0 : 720, left: citacao ? estilo.citacao.left : 0 },
        children: criarTrechos(texto, { font: estilo.font, size, bold: titulo, color: "000000" }),
    };
    if (titulo) {
        opcoes.heading = nivel === undefined
            ? (tipo === "TITULO_DOCUMENTO" ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2)
            : id;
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

function criarDocumentoLegado(estruturaDoTexto, styleKey, info) {
    const estilo = Object.hasOwn(ESTILOS_LEGADOS, styleKey) ? ESTILOS_LEGADOS[styleKey] : ESTILOS_LEGADOS.abnt;
    const { margin, font } = estilo;
    const header = new Header({
        children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({
                text: estilo.autorNoCabecalho ? (info.author || "") : "", font, italics: true, size: 20,
            })],
        })],
    });
    const footer = new Footer({
        children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], font, size: 20 })],
        })],
    });

    return new Document({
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
                children: estruturaDoTexto.map(item => criarParagrafoLegado(item, estilo)),
            },
        ],
    });
}

function opcoesEstilo({ id, nome, nivel }, estilo) {
    const { primeiraLinha, recuoFrances } = estilo;
    return {
        id,
        name: nome,
        // Cada categoria tem propriedades próprias, sem herdar as opções editáveis do corpo.
        basedOn: undefined,
        next: CATEGORIAS.PARAGRAFO_NORMAL.id,
        quickFormat: true,
        paragraph: {
            alignment: ALINHAMENTOS[estilo.alinhamento],
            indent: {
                left: cmParaTwips(estilo.recuoEsquerdo),
                right: cmParaTwips(estilo.recuoDireito),
                ...(recuoFrances > 0 ? { hanging: cmParaTwips(recuoFrances) } : { firstLine: cmParaTwips(primeiraLinha) }),
            },
            spacing: {
                before: ptParaTwips(estilo.antes),
                after: ptParaTwips(estilo.depois),
                line: fatorParaEntrelinhas(estilo.entrelinhas),
                lineRule: LineRuleType.AUTO,
            },
            widowControl: estilo.orfasViuvas,
            keepNext: estilo.manterProximo,
            pageBreakBefore: estilo.quebraAntes,
            outlineLevel: nivel,
        },
        run: {
            font: estilo.fonte,
            size: ptParaMeiosPontos(estilo.tamanho),
            color: estilo.cor,
            bold: estilo.negrito,
            italics: estilo.italico,
            underline: { type: estilo.sublinhado ? UnderlineType.SINGLE : UnderlineType.NONE },
            strike: estilo.tachado,
            allCaps: estilo.capitalizacao === "maiusculas",
            smallCaps: estilo.capitalizacao === "versalete" ? true : undefined,
        },
    };
}

function estilosDocumento(estilos) {
    const padroesNativos = {};
    const estilosNomeados = [];
    for (const item of Object.values(CATEGORIAS)) {
        const opcoes = opcoesEstilo(item, estilos[item.campo]);
        if (item.nativo) padroesNativos[item.nativo] = opcoes;
        else estilosNomeados.push(opcoes);
    }
    return { default: padroesNativos, paragraphStyles: estilosNomeados };
}

function criarDocumento(estruturaDoTexto, configuracao, dados = {}) {
    const perfil = resolverConfiguracao(configuracao);
    const corpo = estruturaDoTexto.map(({ texto, tipo }) => new Paragraph({
        style: categoria(tipo).id,
        children: criarTrechos(texto),
    }));
    const documento = new Document({
        styles: estilosDocumento(perfil.estilos),
        sections: criarSecoes(corpo, perfil, dados),
    });
    if (perfil.pagina.espelhadas) aplicarMargensEspelhadas(documento);
    return documento;
}

async function formatDocx(estruturaDoTexto, styleKey, info = {}) {
    const documento = info.config === undefined
        ? criarDocumentoLegado(estruturaDoTexto, styleKey, info)
        : criarDocumento(estruturaDoTexto, info.config, info.dados);
    return Packer.toBuffer(documento);
}

module.exports = { formatDocx, CATEGORIAS };
