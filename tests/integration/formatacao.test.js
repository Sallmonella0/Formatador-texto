const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { mkdtemp, readdir, rm } = require("node:fs/promises");
const { Socket } = require("node:net");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { ExternalHyperlink, Tab, TextRun } = require("docx");
const mammoth = require("mammoth");
const { capa, documento, textos } = require("../fixtures/documentos");
const { abrirDocx, atributo, elementos } = require("../fixtures/xml");

let servidor, url, temporarios, exemplo;
const tmpAnterior = process.env.TMPDIR;

test.before(async () => {
    // O Formidable escolhe o diretório temporário ao ser importado.
    temporarios = await mkdtemp(join(tmpdir(), "formatador-"));
    process.env.TMPDIR = temporarios;
    const app = require("../../server");
    servidor = app.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    url = "http://127.0.0.1:" + servidor.address().port + "/formatar";
    exemplo = await documento(textos);
});

test.after(async () => {
    await servidor?.[Symbol.asyncDispose]();
    if (tmpAnterior === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = tmpAnterior;
    if (temporarios) await rm(temporarios, { recursive: true, force: true });
});

function enviar(buffer, opcoes = {}, nome = "teste.docx") {
    const form = new FormData();
    if (buffer) form.append("file", new Blob([buffer]), nome);
    form.append("options", JSON.stringify(opcoes));
    return fetch(url, { method: "POST", body: form });
}

async function baixar(buffer, opcoes) {
    const resposta = await enviar(buffer, opcoes);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers.get("content-type"),
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    assert.match(resposta.headers.get("content-disposition"), /^attachment; filename="formatado\.docx"$/);
    return Buffer.from(await resposta.arrayBuffer());
}

const fontes = { abnt: "Times New Roman", apa: "Arial", custom: "Calibri" };
for (const [style, fonte] of Object.entries(fontes)) {
    test("Formatação local em " + style + " com download do DOCX", async () => {
        const buffer = await baixar(exemplo, { style, title: "Capa" });
        const { corpo } = await abrirDocx(buffer);
        assert.equal(atributo(corpo[1], "w:rFonts", "w:ascii"), fonte);
        const { value } = await mammoth.extractRawText({ buffer });
        assert.deepEqual(value.split("\n").filter(Boolean), ["Capa", ...textos]);
        const html = await mammoth.convertToHtml({ buffer });
        assert.match(html.value, /<strong>1\. Introdução<\/strong>/);
        assert.match(html.value, /<p>Texto com acentuação\.<\/p>/);
    });
}

test("preserva espaços, parágrafos vazios, caracteres especiais, acentos e ordem", async () => {
    const original = ["  Ação, maçã & açúcar < 5 > 3  ", "", "ÁÉÍÓÚ — ç € © 𝛑 📚", "Fim.", "Fim."];
    const { corpo } = await abrirDocx(await baixar(await documento(original), capa));
    assert.deepEqual(corpo.map(p => p.textContent), original);
});

test("mantém tabulações e quebras dentro do mesmo parágrafo", async () => {
    const original = await documento([{ children: [
        new TextRun("um"), new TextRun({ children: [new Tab()] }), new TextRun("dois"),
        new TextRun({ text: "três", break: 1 }),
    ] }]);
    const { corpo } = await abrirDocx(await baixar(original));
    assert.equal(corpo.length, 1);
    const partes = elementos(corpo[0], "*").filter(no => ["w:t", "w:tab", "w:br"].includes(no.tagName));
    assert.deepEqual(partes.map(no => no.textContent || no.tagName), ["um", "w:tab", "dois", "w:br", "três"]);
});

test("usa os estilos do documento recebido para título, subtítulo e citação", async () => {
    const original = await documento([
        { text: "um título.", style: "Heading1" },
        { text: "um subtítulo.", style: "Heading2" },
        { text: "uma citação.", style: "Quote" },
    ]);
    const { corpo } = await abrirDocx(await baixar(original));
    assert.deepEqual(corpo.map(p => atributo(p, "w:pStyle", "w:val")), ["Heading1", "Heading2", "Quote"]);
});

test("processa o arquivo com conexões externas bloqueadas, sem tentar acessar links", async t => {
    const original = await documento([{ children: [new ExternalHyperlink({
        link: "https://example.invalid/referencia", children: [new TextRun("Referência fictícia")],
    })] }]);
    const conectar = Socket.prototype.connect;
    const externas = [];
    t.mock.method(Socket.prototype, "connect", function (...args) {
        const destino = Array.isArray(args[0]) ? args[0][0] : args[0];
        if (destino.host !== "127.0.0.1" || Number(destino.port) !== servidor.address().port) {
            externas.push(destino.host);
            throw new Error("Rede externa bloqueada");
        }
        return conectar.apply(this, args);
    });
    const { corpo } = await abrirDocx(await baixar(original));
    assert.equal(corpo[0].textContent, "Referência fictícia");
    assert.deepEqual(externas, []);
});

test("rejeita DOCX vazio ou só com espaços", async () => {
    for (const conteudo of [[], ["  ", ""]]) {
        const resposta = await enviar(await documento(conteudo));
        assert.equal(resposta.status, 400);
        assert.match((await resposta.json()).error, /não contém texto/);
    }
});

test("rejeita arquivo corrompido, extensão incorreta e arquivo de zero bytes", async () => {
    for (const resposta of [
        await enviar(Buffer.from("inválido")),
        await enviar(exemplo, {}, "arquivo.txt"),
        await enviar(Buffer.alloc(0)),
    ]) {
        assert.equal(resposta.status, 400);
        assert.ok((await resposta.json()).error);
    }
});

test("rejeita arquivo acima do limite de 20 MiB", async () => {
    const resposta = await enviar(Buffer.alloc(20 * 1024 * 1024 + 1));
    assert.equal(resposta.status, 413);
    assert.match((await resposta.json()).error, /20 MiB/);
});

test("avisa quando o arquivo não foi enviado", async () => {
    const resposta = await enviar();
    assert.equal(resposta.status, 400);
    assert.equal((await resposta.json()).error, "Nenhum arquivo enviado.");
});

test("recusa opções de formatação inválidas", async () => {
    const resposta = await enviar(exemplo, { style: "desconhecido" });
    assert.equal(resposta.status, 400);
    assert.match((await resposta.json()).error, /Opções/);
});

test("não deixa arquivos temporários após sucesso ou falha", async () => {
    await baixar(exemplo);
    assert.equal((await enviar(Buffer.from("não é um arquivo Word"))).status, 400);
    assert.deepEqual(await readdir(temporarios), []);
});

test("a página de upload usa somente recursos locais acessíveis", async () => {
    const pagina = await fetch(new URL("/", url));
    assert.equal(pagina.status, 200);
    const html = await pagina.text();
    assert.match(html, /id="format-button"/);
    const recursos = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), m => new URL(m[1], pagina.url));
    assert.ok(recursos.some(recurso => recurso.pathname.endsWith(".js")));
    assert.ok(recursos.some(recurso => recurso.pathname.endsWith(".css")));
    for (const recurso of recursos) {
        assert.equal(recurso.origin, new URL(pagina.url).origin);
        const resposta = await fetch(recurso, { redirect: "error" });
        assert.equal(resposta.status, 200);
        assert.ok((await resposta.text()).length > 0);
    }
});
