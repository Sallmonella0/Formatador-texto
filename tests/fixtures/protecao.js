const JSZip = require("jszip");
const { W, R } = require("../../xml");

const pacote = "http://schemas.openxmlformats.org/package/2006";
const ns = `xmlns:w="${W}" xmlns:r="${R}"`;
const estilo = (id, nome = id, propriedades = "") =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nome}"/>${propriedades}</w:style>`;
const run = (texto, rPr = "") => `<w:r>${rPr}<w:t xml:space="preserve">${texto}</w:t></w:r>`;
const p = (runs, pPr = "") => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ""}${runs}</w:p>`;
const pEstilo = id => `<w:pStyle w:val="${id}"/>`;
const quebra = (tipo = "page") => `<w:r><w:br w:type="${tipo}"/></w:r>`;
const campo = tipo => `<w:r><w:fldChar w:fldCharType="${tipo}"/></w:r>`;
const instr = texto => `<w:r><w:instrText xml:space="preserve">${texto}</w:instrText></w:r>`;
const simples = (instrucao, resultado) => `<w:fldSimple w:instr="${instrucao}">${resultado}</w:fldSimple>`;
const tab = "<w:r><w:tab/></w:r>";
const pagina = orientacao => orientacao === "landscape"
    ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>'
    : '<w:pgSz w:w="11906" w:h="16838"/>';
const secao = orientacao => `<w:sectPr>${pagina(orientacao)}
    <w:pgMar w:top="1350" w:right="1530" w:bottom="1440" w:left="1800" w:header="450" w:footer="630" w:gutter="0"/>
    </w:sectPr>`;
const centralizado = '<w:spacing w:before="950" w:after="650"/><w:jc w:val="center"/>';
const tituloGrande = '<w:rPr><w:b/><w:color w:val="21406B"/><w:sz w:val="54"/><w:highlight w:val="yellow"/></w:rPr>';
const quebraAntes = '<w:pageBreakBefore/>';
const guia = '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="8100"/></w:tabs>';

function entrada(rotulo, alvo, pagina) {
    return `<w:hyperlink w:anchor="${alvo}">${run(rotulo)}${tab}${campo("begin")}${instr(" PAGEREF " + alvo + " \\h ")}${campo("separate")}${run(pagina)}${campo("end")}</w:hyperlink>`;
}

function marcador(rotulo, id, alvo) {
    return `<w:bookmarkStart w:id="${id}" w:name="${alvo}"/>${run(rotulo)}<w:bookmarkEnd w:id="${id}"/>`;
}

async function amostraXml(conteudo, { prefixo = "w", estilos = [] } = {}) {
    const zip = new JSZip();
    const rel = (id, tipo, destino) => `<Relationship Id="${id}" Type="${R}/${tipo}" Target="${destino}"/>`;
    const rels = itens => `<Relationships xmlns="${pacote}/relationships">${itens}</Relationships>`;
    zip.file("[Content_Types].xml", `<Types xmlns="${pacote}/content-types">
        <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
        <Default Extension="xml" ContentType="application/xml"/>
        ${["document", "styles"].map(parte => `<Override PartName="/word/${parte}.xml"
            ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${parte === "document" ? "document.main" : parte}+xml"/>`).join("")}
        </Types>`);
    zip.file("_rels/.rels", rels(rel("doc", "officeDocument", "word/document.xml")));
    zip.file("word/_rels/document.xml.rels", rels(rel("estilos", "styles", "styles.xml")));
    const aplicarPrefixo = xml => prefixo === "w" ? xml : xml.replaceAll("w:", prefixo + ":").replace("xmlns:w=", "xmlns:" + prefixo + "=");
    zip.file("word/document.xml", aplicarPrefixo(`<w:document ${ns}><w:body>${conteudo}</w:body></w:document>`));
    zip.file("word/styles.xml", aplicarPrefixo(`<w:styles ${ns}>
        <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
        ${estilo("Title", "Title", '<w:rPr><w:sz w:val="48"/></w:rPr>')}
        ${estilo("Heading1", "heading 1", '<w:pPr><w:outlineLvl w:val="0"/></w:pPr>')}
        ${estilos.join("")}</w:styles>`));
    return zip.generateAsync({ type: "nodebuffer" });
}

function amostraProtecao() {
    const capa = [
        p(run("OBSERVATÓRIO DAS PEDRAS"), centralizado),
        p(run("Atlas de Pedra", tituloGrande), pEstilo("Normal") + centralizado),
        p(run("Equipe Horizonte"), pEstilo("Normal") + centralizado),
        p(quebra()),
    ];
    const listas = [
        p(run("Sumário"), pEstilo("CabecalhoSumario")),
        p(campo("begin") + instr(" T") + instr('OC \\o "1-2" \\h ') + campo("separate")),
        p(run("1 Caminhos") + tab + campo("begin") + instr(" PAGEREF _TocCaminhos \\h ") +
            campo("separate") + run("3") + campo("end"), guia),
        p(entrada("2 Trilhas", "_TocTrilhas", "3"), guia),
        p(campo("end")),
    ];
    const corpo = [
        p(marcador("1 Caminhos", 21, "_TocCaminhos"), pEstilo("Heading1") + quebraAntes),
        p(run("O percurso começou ao amanhecer.", '<w:rPr><w:rFonts w:ascii="Tahoma"/><w:sz w:val="30"/></w:rPr>'), pEstilo("Normal")),
        p(marcador("2 Trilhas", 22, "_TocTrilhas"), pEstilo("Heading1")),
        p(run("A equipe observou as rochas ao longo da trilha."), pEstilo("Normal")),
    ];
    return amostraXml([...capa, ...listas, ...corpo, secao()].join(""), {
        estilos: [estilo("CabecalhoSumario", "Título do Sumário")],
    });
}


function amostraCampos() {
    const guiaLocal = estilo("IndicePT", "Sumário 2", `<w:pPr>${guia}</w:pPr><w:rPr><w:color w:val="206953"/></w:rPr>`);
    const varianteHerdada = estilo("Resultado", "Navegação local", '<w:basedOn w:val="IndicePT"/>');
    const listaFiguras = p(simples(' TOC \\c &quot;Figura&quot; ', run("4 Figura de exemplo") + tab + run("7")), guia);
    const listaTabelas = `<w:sdt><w:sdtPr><w:docPartObj><w:docPartGallery w:val="Table of Figures"/></w:docPartObj>
        </w:sdtPr><w:sdtContent>${p(campo("begin") + instr(' TOC \\c "Tabela" ') + campo("separate") +
            run("5 Tabela de exemplo") + tab + run("8") + campo("end"), guia)}
        ${p(run("ANEXOS CARTOGRÁFICOS"))}</w:sdtContent></w:sdt>`;
    const regional = p(run("6 Entrada somente com estilo"), pEstilo("IndicePT"));
    const herdada = p(run("7 Entrada com estilo derivado"), pEstilo("Resultado"));
    const misto = p(run("Consulte ") + simples(" REF Trilhas ", run("a referência")) + run(" para mais detalhes.") +
        campo("begin") + instr(" PAGE") + instr("REF Trilhas ") + campo("separate") + run("8") + campo("end"), pEstilo("Normal"));
    const invalido = p(campo("begin") + instr(" TOC \\h ") + campo("separate") + run("8 Campo sem fechamento"), guia);
    const resultadoParcial = p(entrada("8 Detalhe de trilhas", "Trilhas", "8"), guia);
    const tituloReal = p(marcador("9 Trilhas numeradas", 1, "Trilhas"));
    return amostraXml(listaFiguras + listaTabelas + regional + herdada + misto + invalido + resultadoParcial + tituloReal +
        p(run("O texto depois do campo incompleto usa o perfil."), pEstilo("Normal")) + secao(),
    { prefixo: "x", estilos: [guiaLocal, varianteHerdada] });
}

function amostraFolhas(titulo = "Atlas das Folhas") {
    const folhas = [
        p(run(titulo, tituloGrande), pEstilo("Capa") + centralizado),
        p(run("Equipe do Herbário"), pEstilo("Capa")),
        p(run(titulo, tituloGrande), pEstilo("Rosto") + centralizado),
        p(run("Projeto de catalogação do herbário."), pEstilo("Rosto")),
        p(run("Resumo"), pEstilo("Resumo") + centralizado),
        p(run("Este parágrafo pertence ao resumo."), pEstilo("Normal")),
        p(run("1 Levantamento"), pEstilo("Heading1")),
        p(run("Esta seção tem conteúdo textual."), pEstilo("Normal")),
        p("", secao()),
        p(run("2 Cartografia"), pEstilo("Heading1")),
        p(run("Esta seção é paisagem."), pEstilo("Normal")),
    ];
    return amostraXml(folhas.join("") + secao("landscape"), {
        estilos: [estilo("Capa"), estilo("Rosto", "Folha de rosto"), estilo("Resumo")],
    });
}

function amostraSemCapa() {
    return amostraXml(p(run("Título de um artigo", tituloGrande), pEstilo("Title") + centralizado) +
        p(run("Este é o primeiro parágrafo argumentativo."), pEstilo("Normal")) +
        p(run("O corpo continua na mesma página."), pEstilo("Normal")) + secao());
}

module.exports = { amostraProtecao, amostraCampos, amostraFolhas, amostraSemCapa };
