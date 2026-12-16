const { readFile, writeFile } = require("node:fs/promises");
const path = require("node:path");
const {
    Document, HeadingLevel, ImageRun, Math: Formula, MathRun, Packer,
    PageOrientation, Paragraph, SectionType, Table, TableCell, TableRow,
} = require("docx");
const JSZip = require("jszip");

const dataFixa = new Date("2000-01-01T00:00:00Z");
const paragrafo = text => new Paragraph({ text });
const secao = (titulo, ...children) => ({
    children: [new Paragraph({ text: titulo, heading: HeadingLevel.HEADING_1 }), ...children],
});

async function exemplos() {
    const figura = await readFile(path.join(__dirname, "figura-sintetica.png"));
    return [
        ["01-simples", secao("Documento de teste",
            paragrafo("Ação, educação e ciências. Este texto é inteiramente fictício."))],
        ["02-academico", secao("1. Introdução",
            paragrafo("Estudo simulado de bibliotecas comunitárias."),
            new Paragraph({ text: "1.1 Método", heading: HeadingLevel.HEADING_2 }),
            paragrafo("A amostra é fictícia e serve para testar a hierarquia de títulos."))],
        ["03-imagem", secao("Registro visual",
            new Paragraph({ children: [new ImageRun({
                type: "png", data: figura, transformation: { width: 160, height: 100 },
                altText: { title: "Figura sintética", description: "Dois blocos de cor", name: "figura" },
            })] }),
            paragrafo("Figura 1. Dois blocos de cor produzidos para este exemplo."))],
        ["04-tabela", secao("Dados de demonstração", new Table({
            rows: [["Grupo fictício", "Quantidade"], ["A", "12"], ["B", "18"]].map(valores =>
                new TableRow({ children: valores.map(valor =>
                    new TableCell({ children: [paragrafo(valor)] })) })),
        }))],
        ["05-equacao", secao("Equação de demonstração",
            new Paragraph({ children: [new Formula({ children: [new MathRun("x + y = 42")] })] }),
            paragrafo("A expressão acima é uma equação nativa do arquivo de entrada."))],
        ["06-citacao", secao("Citação fictícia", paragrafo("Exemplo de um trecho citado."),
            new Paragraph({ style: "Quote", text: "A margem permite observar como a mancha do texto se organiza na página. " +
                "Este trecho é uma citação inteiramente inventada e existe para que a saída possa ser conferida " +
                "em um editor de documentos com a visualização de estilos habilitada." }))],
        ["07-referencias", secao("Referências fictícias",
            paragrafo("ALMEIDA, Ana Fictícia. Caderno de estudos inventados. Editora Imaginária, 2000."),
            paragrafo("SILVA, João Fictício. Arquivos de demonstração. Editora Imaginária, 2001."))],
        ["08-lista", secao("Lista de verificação",
            new Paragraph({ text: "Selecionar um DOCX fictício", bullet: { level: 0 } }),
            new Paragraph({ text: "Escolher um perfil", bullet: { level: 0 } }),
            new Paragraph({ text: "Abrir o documento formatado", bullet: { level: 1 } }))],
        ["09-secoes", secao("Primeira seção", paragrafo("Texto em página vertical.")), {
            ...secao("Segunda seção", paragrafo("Texto em página horizontal.")),
            properties: { type: SectionType.NEXT_PAGE, page: { size: { orientation: PageOrientation.LANDSCAPE } } },
        }],
        ["10-tcc-ficticio", secao("Resumo",
            paragrafo("Simulação de um trabalho acadêmico sobre circulação de livros em uma cidade inventada."),
            new Paragraph({ text: "1. Introdução", heading: HeadingLevel.HEADING_1 }),
            paragrafo("Este TCC fictício reúne um resumo, um método e uma conclusão."),
            new Paragraph({ text: "1.1 Observação", heading: HeadingLevel.HEADING_2 }),
            paragrafo("Os nomes e os resultados são sintéticos."),
            new Paragraph({ text: "2. Conclusão", heading: HeadingLevel.HEADING_1 }),
            paragrafo("A amostra permite verificar a ordem do conteúdo reconstruído."))],
    ];
}

async function empacotar(titulo, sections) {
    const doc = new Document({
        title: titulo,
        creator: "FORMARE — exemplos sintéticos",
        styles: { paragraphStyles: [{ id: "Quote", name: "Quote", basedOn: "Normal" }] },
        sections,
    });
    const zip = await JSZip.loadAsync(await Packer.toBuffer(doc));
    // Fixar metadados e datas do ZIP apenas para reproduzir as amostras.
    const caminho = "docProps/core.xml";
    const metadados = await zip.file(caminho).async("string");
    zip.file(caminho, metadados.replace(/>[^<]+(?=<\/dcterms:(?:created|modified)>)/g,
        ">" + dataFixa.toISOString()));
    zip.forEach((nome, entrada) => { entrada.date = dataFixa; });
    return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

async function gerar() {
    for (const [nome, ...secoes] of await exemplos()) {
        const arquivo = await empacotar(nome, secoes);
        await writeFile(path.join(__dirname, nome + ".docx"), arquivo);
    }
}

gerar().catch(erro => {
    console.error(erro);
    process.exitCode = 1;
});
