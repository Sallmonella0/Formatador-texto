const {
    AlignmentType, Document, HeadingLevel, LevelFormat, Packer, PageBreak,
    Paragraph, Tab, Table, TableCell, TableRow, TextRun,
} = require("docx");

const titulos = ["1. Monitoramento da irrigação", "1.1 Coleta de dados", "1.1.1 Sensores"];
const itens = ["INSPECIONAR O CANAL", "Registrar o horário", "Anotar a leitura"];
const citacao = "A água percorreu o canal de ensaio em velocidade constante.";
const trechoMisto = ["A síntese inclui ", "vazão média", " e ", "umidade relativa", "."];
const textoAntesDaQuebra = "A próxima página reúne as medições de controle.";
const textoComControles = ["Sensor", "Leitura", "Acompanhamento"];
const medicao = "A estação HÇ-042 registrou 23,5 °C durante a inspeção.";
const dados = [
    ["Setor", "Pressão (kPa)", "Vazão (L/min)", "Condição"],
    ["Norte", "120", "8,1", "Estável"],
    ["Sul", "121", "8,2", "Estável"],
    ["Leste", "118", "7,9", "Atenção"],
    ["Oeste", "123", "8,3", "Estável"],
    ["Central", "120", "8,0", "Estável"],
];
const observacoes = Array.from({ length: 16 }, (_, indice) =>
    `Observação fictícia ${indice + 1}. A válvula permaneceu aberta durante a coleta.`);
const marcadorFinal = "FORMARE-042";

const textos = [
    ...titulos, ...itens, citacao, trechoMisto.join(""), textoAntesDaQuebra,
    textoComControles.join(""), medicao, ...observacoes.slice(0, 8), ...dados.flat(),
    ...observacoes.slice(8), marcadorFinal,
];

const paragrafo = text => new Paragraph({ text });

async function amostraIrrigacao() {
    return Packer.toBuffer(new Document({
        styles: { paragraphStyles: [{ id: "Quote", name: "Quote", basedOn: "Normal" }] },
        numbering: { config: [{ reference: "inspecao", levels: [{
            level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START,
        }] }] },
        sections: [{ children: [
            ...titulos.map((text, indice) => new Paragraph({ text, heading: [
                HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3,
            ][indice] })),
            ...itens.map(text => new Paragraph({ text, numbering: { reference: "inspecao", level: 0 } })),
            new Paragraph({ text: citacao, style: "Quote" }),
            new Paragraph({ children: [
                new TextRun(trechoMisto[0]),
                new TextRun({ text: trechoMisto[1], bold: true }),
                new TextRun(trechoMisto[2]),
                new TextRun({ text: trechoMisto[3], italics: true }),
                new TextRun(trechoMisto[4]),
            ] }),
            new Paragraph({ children: [new TextRun(textoAntesDaQuebra), new PageBreak()] }),
            new Paragraph({ children: [
                new TextRun({ children: [textoComControles[0], new Tab(), textoComControles[1]] }),
                new TextRun({ text: textoComControles[2], break: 1 }),
            ] }),
            paragrafo(medicao),
            ...observacoes.slice(0, 8).map(paragrafo),
            new Table({ rows: dados.map(linha => new TableRow({ children: linha.map(texto =>
                new TableCell({ children: [paragrafo(texto)] })) })) }),
            ...observacoes.slice(8).map(paragrafo),
            paragrafo(marcadorFinal),
        ] }],
    }));
}

module.exports = { amostraIrrigacao, textos, titulos, itens, textoComControles, dados, trechoMisto };
