// Pacote sintético independente. Todos os XMLs e vínculos são escritos sem o gerador do aplicativo.
const JSZip = require("jszip");

const w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const r = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const a = "http://schemas.openxmlformats.org/drawingml/2006";
const pacote = "http://schemas.openxmlformats.org/package/2006";
const tipo = "application/vnd.openxmlformats-officedocument.";
const ns = `xmlns:w="${w}" xmlns:r="${r}"`;
const texto = t => `<w:r><w:t xml:space="preserve">${t}</w:t></w:r>`;
const paragrafo = t => `<w:p>${texto(t)}</w:p>`;
const estilo = id => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${id}"/></w:style>`;

function relacoes(lista) {
    return `<Relationships xmlns="${pacote}/relationships">${lista.map(([id, tipo, alvo, modo = "Internal"]) =>
        `<Relationship Id="${id}" Type="${r}/${tipo}" Target="${alvo}" TargetMode="${modo}"/>`).join("")}</Relationships>`;
}

function tabela() {
    const aninhada = `<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="900"/></w:tblGrid>
        <w:tr><w:tc>${paragrafo("Nível interno")}</w:tc></w:tr></w:tbl>`;
    return `<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="4500"/><w:jc w:val="center"/>
        <w:tblBorders><w:top w:val="double" w:sz="8" w:color="FF1122"/></w:tblBorders></w:tblPr>
        <w:tblGrid>${'<w:gridCol w:w="1500"/>'.repeat(3)}</w:tblGrid>
        <w:tr><w:tc><w:tcPr><w:gridSpan w:val="2"/></w:tcPr>${paragrafo("A e B")}</w:tc>
        <w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr>${paragrafo("Coluna")}</w:tc></w:tr>
        <w:tr><w:tc>${aninhada}<w:p/></w:tc><w:tc>${paragrafo("B2")}</w:tc>
        <w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc></w:tr></w:tbl>`;
}

function desenho(id, flutuante, grafico) {
    const tag = flutuante ? "wp:anchor" : "wp:inline";
    const posicao = flutuante ? ` simplePos="0" relativeHeight="2" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">
        <wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>15875</wp:posOffset></wp:positionH>
        <wp:positionV relativeFrom="paragraph"><wp:posOffset>31750</wp:posOffset></wp:positionV>` : ">";
    const conteudo = grafico ? '<c:chart r:id="grafico"/>' : `<pic:pic><pic:nvPicPr>
        <pic:cNvPr id="${id}" name="Pixel"/><pic:cNvPicPr/></pic:nvPicPr>
        <pic:blipFill><a:blip r:embed="imagem"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
        <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="457200"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>`;
    return `<w:r><w:drawing><${tag}${posicao}<wp:extent cx="914400" cy="457200"/>
        ${flutuante ? '<wp:wrapSquare wrapText="bothSides"/>' : ""}
        <wp:docPr id="${id}" name="Objeto ${id}"/><a:graphic><a:graphicData uri="${a}/${grafico ? "chart" : "picture"}">
        ${conteudo}</a:graphicData></a:graphic></${tag}></w:drawing></w:r>`;
}

function lista() {
    return [[7, 0], [7, 1], [8, 0]].map(([id, nivel], indice) =>
        `<w:p><w:pPr><w:numPr><w:ilvl w:val="${nivel}"/><w:numId w:val="${id}"/></w:numPr></w:pPr>
        ${texto("Item " + indice)}</w:p>`).join("");
}

function documento() {
    return `<w:document ${ns} xmlns:a="${a}/main" xmlns:wp="${a}/wordprocessingDrawing"
        xmlns:c="${a}/chart" xmlns:pic="${a}/picture" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
        xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:teste="urn:formare:teste" mc:Ignorable="teste">
        <w:body>
        <w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${texto("Caderno de ensaio")}</w:p>
        ${paragrafo("──── RELATÓRIO DE CAMPO • 1 ────")}
        <w:p teste:origem="local"><w:pPr><w:ind w:left="100" w:firstLine="200"/></w:pPr>
        <w:r><w:rPr><w:rFonts w:ascii="Tahoma"/><w:i/></w:rPr><w:t xml:space="preserve">  Variação ácida.  </w:t></w:r></w:p>
        ${tabela()}${lista()}
        <w:p>${desenho(1, false)}${desenho(2, true)}${desenho(3, false, true)}</w:p>
        <w:p><w:pPr><w:pStyle w:val="Caption"/></w:pPr>${texto("Figura 1. Registro.")}</w:p>
        <w:p><w:bookmarkStart w:id="4" w:name="Local"/>${texto("Origem")}<w:bookmarkEnd w:id="4"/>
        <w:hyperlink r:id="link">${texto("Leia aqui")}</w:hyperlink><w:r><w:sym w:font="Symbol" w:char="F0B1"/></w:r>
        <m:oMath><m:r><m:t>π</m:t></m:r></m:oMath></w:p>
        <w:p><w:pPr><w:sectPr><w:headerReference w:type="default" r:id="topo"/><w:footerReference w:type="default" r:id="base"/>
        <w:pgSz w:w="11906" w:h="16838" w:orient="portrait"/></w:sectPr></w:pPr>
        <w:fldSimple w:instr=" REF Local ">${texto("Origem")}</w:fldSimple></w:p>
        ${paragrafo("──── RELATÓRIO DE CAMPO • 2 ────")}
        <w:p><w:commentRangeStart w:id="0"/>${texto("Anotado")}<w:commentRangeEnd w:id="0"/>
        <w:r><w:commentReference w:id="0"/></w:r><w:r><w:footnoteReference w:id="1"/></w:r>
        <w:del w:id="2" w:author="Teste"><w:r><w:delText>Antes</w:delText></w:r></w:del>
        <w:ins w:id="3" w:author="Teste">${texto("Depois")}</w:ins></w:p>
        <w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/></w:sectPr>
        </w:body></w:document>`;
}

async function amostraEstruturas() {
    const zip = new JSZip();
    const arquivos = {
        "document.xml": "document.main", "styles.xml": "styles", "header1.xml": "header", "footer1.xml": "footer",
        "numbering.xml": "numbering", "comments.xml": "comments", "footnotes.xml": "footnotes",
    };
    zip.file("[Content_Types].xml", `<Types xmlns="${pacote}/content-types">
        <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
        <Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>
        <Override PartName="/word/charts/chart1.xml" ContentType="${tipo}drawingml.chart+xml"/>
        ${Object.entries(arquivos).map(([nome, parte]) =>
        `<Override PartName="/word/${nome}" ContentType="${tipo}wordprocessingml.${parte}+xml"/>`).join("")}</Types>`);
    zip.file("_rels/.rels", relacoes([["doc", "officeDocument", "word/document.xml"]]));
    zip.file("word/_rels/document.xml.rels", relacoes([
        ["estilo", "styles", "styles.xml"], ["topo", "header", "header1.xml"], ["base", "footer", "footer1.xml"],
        ["lista", "numbering", "numbering.xml"], ["imagem", "image", "media/pixel.png"],
        ["grafico", "chart", "charts/chart1.xml"], ["notas", "footnotes", "footnotes.xml"],
        ["comentarios", "comments", "comments.xml"], ["link", "hyperlink", "https://example.invalid/", "External"],
    ]));
    zip.file("word/document.xml", documento());
    zip.file("word/styles.xml", `<w:styles ${ns}>${estilo("Title")}${estilo("Caption")}</w:styles>`);
    zip.file("word/header1.xml", `<w:hdr ${ns}>${paragrafo("Cabeçalho original")}</w:hdr>`);
    zip.file("word/footer1.xml", `<w:ftr ${ns}>${paragrafo("Rodapé original")}</w:ftr>`);
    zip.file("word/footnotes.xml", `<w:footnotes ${ns}><w:footnote w:id="1">${paragrafo("Nota")}</w:footnote></w:footnotes>`);
    zip.file("word/comments.xml", `<w:comments ${ns}><w:comment w:id="0" w:author="Teste">${paragrafo("Comentário")}</w:comment></w:comments>`);
    zip.file("word/numbering.xml", `<w:numbering ${ns}><w:abstractNum w:abstractNumId="2">
        <w:multiLevelType w:val="multilevel"/>${[0, 1].map(n => `<w:lvl w:ilvl="${n}"><w:start w:val="1"/>
        <w:numFmt w:val="decimal"/><w:lvlText w:val="${n ? "%1.%2." : "%1."}"/></w:lvl>`).join("")}</w:abstractNum>
        <w:num w:numId="7"><w:abstractNumId w:val="2"/></w:num>
        <w:num w:numId="8"><w:abstractNumId w:val="2"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="3"/></w:lvlOverride></w:num></w:numbering>`);
    zip.file("word/media/pixel.png", "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", { base64: true });
    zip.file("word/charts/chart1.xml", `<c:chartSpace xmlns:c="${a}/chart"><c:chart><c:plotArea><c:pieChart>
        <c:ser><c:idx val="0"/><c:order val="0"/><c:val><c:numLit><c:ptCount val="1"/>
        <c:pt idx="0"><c:v>42</c:v></c:pt></c:numLit></c:val></c:ser></c:pieChart></c:plotArea></c:chart></c:chartSpace>`);
    return zip.generateAsync({ type: "nodebuffer" });
}

module.exports = { amostraEstruturas };
