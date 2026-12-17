// Experimento local, exclusivamente com as duas amostras sintéticas do repositório.
// O protótipo deliberadamente incompleto nunca é carregado pelo servidor.
const { readFileSync, writeFileSync } = require("node:fs");
const { resolve, join } = require("node:path");
const { execFileSync } = require("node:child_process");
const JSZip = require("jszip");
const { DOMParser } = require("@xmldom/xmldom");
const limites = require("../limites");

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const buscar = (no, nome) => Array.from(no.getElementsByTagNameNS(W, nome));
const filhos = no => Array.from(no.childNodes).filter(n => n.namespaceURI === W);
const config = {
    versao: 1, base: "abnt", capa: false, folhaRosto: false,
    estilos: { corpo: { fonte: "Georgia", tamanho: 11, entrelinhas: 1.5, primeiraLinha: 1.25,
        alinhamento: "justificado", recuoEsquerdo: 0, recuoDireito: 0 } },
    pagina: { margens: { esquerda: 3.5, direita: 2, superior: 3, inferior: 2 } },
};

async function corpo(zip) {
    const xml = await zip.file("word/document.xml").async("string");
    return buscar(new DOMParser().parseFromString(xml, "application/xml"), "body")[0];
}

function criarPrototipo() {
    const { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, Tab, PageBreak } = require("docx");
    const { validarPacote } = require("../pacote");
    function trecho(r) {
        const estilo = {
            font: config.estilos.corpo.fonte, size: 22,
            bold: buscar(r, "b").length > 0, italics: buscar(r, "i").length > 0,
        };
        return filhos(r).flatMap(n => {
            if (n.localName === "t") return [new TextRun({ ...estilo, text: n.textContent })];
            if (n.localName === "tab") return [new TextRun({ children: [new Tab()] })];
            if (n.localName === "br") {
                return [n.getAttributeNS(W, "type") === "page" ? new PageBreak() : new TextRun({ break: 1 })];
            }
            return [];
        });
    }
    function blocos(no) {
        return filhos(no).flatMap(n => {
            if (n.localName === "p") return [new Paragraph({
                children: buscar(n, "r").flatMap(trecho), alignment: "both", spacing: { line: 360 }, indent: { firstLine: 709 },
            })];
            if (n.localName !== "tbl") return [];
            return [new Table({
                rows: buscar(n, "tr").map(linha => new TableRow({
                    children: buscar(linha, "tc").map(celula => new TableCell({ children: blocos(celula) })),
                })),
            })];
        });
    }
    return async arquivo => {
        const zip = await JSZip.loadAsync(await validarPacote(arquivo, limites));
        return Packer.toBuffer(new Document({ sections: [{
            properties: { page: { margin: { left: 1984, right: 1134, top: 1701, bottom: 1134 } } },
            children: blocos(await corpo(zip)),
        }] }));
    };
}

function carregarMotor(motor, pasta) {
    if (motor === "modelo") return criarPrototipo();
    const raiz = motor === "base" ? join(pasta, "base") : resolve(__dirname, "..");
    const { processar } = require(join(raiz, "trabalho"));
    const { lerOpcoes } = require(join(raiz, "http/opcoes"));
    const opcoes = lerOpcoes(JSON.stringify(motor === "base" ? { config } : { config, modo: "completo" }));
    return async arquivo => {
        const resposta = await processar({ arquivo, limites, opcoes });
        if (!resposta.resultado) throw new Error(resposta.error);
        return resposta.resultado;
    };
}

async function inspecionar(bytes) {
    const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
    const partes = new Map();
    for (const entrada of Object.values(zip.files)) {
        if (!entrada.dir) partes.set(entrada.name, await entrada.async("nodebuffer"));
    }
    const body = await corpo(zip);
    const textos = buscar(body, "p").map(p => buscar(p, "t").map(t => t.textContent).join("")).filter(Boolean);
    const contagens = Object.fromEntries(["tbl", "tc", "gridSpan", "numPr", "hyperlink", "drawing"]
        .map(nome => [nome, buscar(body, nome).length]));
    contagens.paginasExplicitas = buscar(body, "br").filter(n => n.getAttributeNS(W, "type") === "page").length;
    return { partes, textos, contagens };
}

async function executar() {
    const [destino, motor, nome] = process.argv.slice(2);
    if (!destino) throw new Error("Informe o diretório do experimento com a base 1.2.0.");
    const pasta = resolve(destino);
    if (motor) {
        const gerar = carregarMotor(motor, pasta);
        const arquivo = readFileSync(join(pasta, nome + ".docx"));
        const inicio = performance.now();
        const resultado = await gerar(arquivo);
        const ms = performance.now() - inicio;
        const rssMiB = process.resourceUsage().maxRSS / 1024;
        writeFileSync(join(pasta, nome + "-" + motor + ".docx"), resultado);
        console.log(JSON.stringify({ ms, rssMiB }));
        return;
    }

    const { amostraIrrigacao } = require("../tests/fixtures/irrigacao");
    const irrigacao = await amostraIrrigacao();
    // A grade original tem só 100 twips por coluna. Criar outra ENTRADA
    // para também conferir a leitura visual das células no LibreOffice.
    const grade = await JSZip.loadAsync(irrigacao);
    const doc = (await corpo(grade)).ownerDocument;
    for (const coluna of buscar(doc, "gridCol")) coluna.setAttributeNS(W, "w:w", "2000");
    grade.file("word/document.xml", doc.toString());
    const larga = await grade.generateAsync({ type: "nodebuffer" });
    writeFileSync(join(pasta, "larga.docx"), larga);
    writeFileSync(join(pasta, "larga-seletivo.docx"), await carregarMotor("seletivo", pasta)(larga));

    for (const [nome, arquivo] of [
        ["irrigacao", irrigacao], ["coleta", readFileSync(join(__dirname, "coleta.docx"))],
    ]) {
        writeFileSync(join(pasta, nome + ".docx"), arquivo);
        const entrada = await inspecionar(arquivo);
        console.log(nome, entrada.partes.size, entrada.textos.length, entrada.contagens);
        for (const motor of ["base", "modelo", "seletivo"]) {
            const amostras = Array.from({ length: 3 }, () => JSON.parse(execFileSync(process.execPath, [
                "--max-old-space-size=256", __filename, pasta, motor, nome,
            ], { timeout: limites.processamentoMs })));
            const mediana = chave => amostras.map(a => a[chave]).sort((a, b) => a - b)[1].toFixed(1);
            const saida = await inspecionar(readFileSync(join(pasta, nome + "-" + motor + ".docx")));
            const alteradas = [...entrada.partes].filter(([k, b]) => !saida.partes.get(k)?.equals(b)).map(([k]) => k);
            console.log(motor, {
                ms: mediana("ms"), rssMiB: mediana("rssMiB"), ...saida.contagens,
                mesmosTextos: JSON.stringify(entrada.textos) === JSON.stringify(saida.textos),
                alteradas, ausentes: alteradas.filter(k => !saida.partes.has(k)),
                novas: [...saida.partes.keys()].filter(k => !entrada.partes.has(k)),
            });
        }
    }
}

executar();
