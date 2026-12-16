const test = require("node:test");
const assert = require("node:assert/strict");
const { Socket } = require("node:net");
const { ExternalHyperlink, TextRun } = require("docx");
const JSZip = require("jszip");
const { documento, textos } = require("../fixtures/documentos");
const { processar } = require("../../trabalho");
const limites = require("../../limites");
const { validarPacote, LimitePacote } = require("../../pacote");

let pedido;
test.before(async () => {
    pedido = { arquivo: await documento(textos), limites, opcoes: { style: "abnt" } };
});

test("falha de geração retorna mensagem pública e não impede nova geração", async () => {
    const erro = await processar(pedido, () => { throw new Error("interno"); });
    assert.deepEqual(erro, { status: 500, error: "Não foi possível gerar o documento." });
    assert.ok((await processar(pedido)).resultado.length);
});

test("não abre conexões nem registra conteúdo durante o processamento isolável", async t => {
    const arquivo = await documento([{ children: [new ExternalHyperlink({
        link: "https://example.invalid", children: [new TextRun("amostra fictícia")],
    })] }]);
    const rede = t.mock.method(Socket.prototype, "connect", () => { throw new Error(); });
    const logs = ["log", "error", "warn", "info", "debug"].map(nome => t.mock.method(console, nome, () => {}));
    assert.ok((await processar({ ...pedido, arquivo })).resultado.length);
    assert.equal((await processar({ ...pedido, arquivo: Buffer.from("privado") })).status, 400);
    for (const fn of [rede, ...logs]) assert.equal(fn.mock.callCount(), 0);
});

test("valida o total acumulado, inclusive partes sem uso pelo leitor", async () => {
    const zip = new JSZip().file("[Content_Types].xml", "abc").file("dados", "a".repeat(1000));
    const arquivo = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
    const config = { ...limites, entradas: 2, expandido: 1003 };
    assert.ok(await validarPacote(arquivo, config));
    await assert.rejects(validarPacote(arquivo, { ...config, expandido: 1002 }), LimitePacote);
    await assert.rejects(validarPacote(arquivo, { ...config, entradas: 1 }), LimitePacote);
});

test("rejeita divergência entre expansão declarada e real, CRC inválido e ZIP comum", async () => {
    const zip = new JSZip().file("dados", "abc");
    await assert.rejects(validarPacote(await zip.generateAsync({ type: "nodebuffer" }), limites));
    zip.file("[Content_Types].xml", "abc");
    for (const offset of [24, 16]) {
        const arquivo = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
        const central = arquivo.indexOf(Buffer.from("PK\x01\x02"));
        arquivo.writeUInt32LE(1, central + offset);
        await assert.rejects(validarPacote(arquivo, limites));
    }
});

test("distingue documento vazio e limites de pacote e saída", async () => {
    assert.equal((await processar({ ...pedido, arquivo: await documento([]) })).status, 400);
    for (const chave of ["entradas", "saida"]) {
        const res = await processar({ ...pedido, limites: { ...limites, [chave]: 1 } });
        assert.equal(res.status, 413);
    }
});

test("recusa pacote criptografado antes da leitura", async () => {
    const dados = Buffer.from(pedido.arquivo);
    dados[dados.indexOf(Buffer.from("PK\x01\x02")) + 8] |= 1;
    await assert.rejects(validarPacote(dados, limites));
});

test("o monitor do processo verifica a memória e fecha o canal após a resposta", async t => {
    const { responder } = require("../../trabalho");
    const uso = t.mock.method(process, "resourceUsage");
    const canal = { send: t.mock.fn((res, fim) => fim()), disconnect: t.mock.fn() };
    await responder(pedido, canal);
    assert.ok(uso.mock.callCount() >= 2);
    assert.ok(canal.send.mock.calls[0].arguments[0].resultado.length);
    assert.equal(canal.disconnect.mock.callCount(), 1);
});

test("não permite duas versões da mesma parte no diretório do ZIP", async () => {
    const zip = new JSZip().file("[Content_Types].xml", "abc").file("um.xml", "1").file("do.xml", "2");
    const dados = await zip.generateAsync({ type: "nodebuffer" });
    Buffer.from("um.xml").copy(dados, dados.lastIndexOf("do.xml"));
    await assert.rejects(validarPacote(dados, limites));
});

test("uma solicitação já cancelada não inicia a leitura do arquivo", async () => {
    const { executar } = require("../../isolamento");
    const resposta = await executar(pedido, AbortSignal.abort());
    assert.equal(resposta.status, 500);
    assert.equal(resposta.resultado, undefined);
});
