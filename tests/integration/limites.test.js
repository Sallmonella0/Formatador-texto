const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const processos = require("node:child_process");
const { setTimeout: esperar } = require("node:timers/promises");
const JSZip = require("jszip");
const { documento, textos } = require("../fixtures/documentos");
const { criarApp } = require("../../server");
const { executar } = require("../../isolamento");
const padrao = require("../../limites");

let exemplo;
test.before(async () => { exemplo = await documento(textos); });

async function iniciar(t, config = {}, processar) {
    const limites = { ...padrao, ...config };
    const servidor = criarApp(limites, processar).listen(0, "127.0.0.1");
    await once(servidor, "listening");
    t.after(() => {
        servidor.closeAllConnections();
        servidor.close();
    });
    const origem = "http://127.0.0.1:" + servidor.address().port;
    const url = origem + "/formatar";
    function enviar(buffer = exemplo, headers, extra) {
        const body = new FormData();
        body.append("file", new Blob([buffer]), "privado.docx");
        extra?.(body);
        return fetch(url, { method: "POST", body, headers });
    }
    return { url, origem, enviar, limites };
}

async function verificarErro(res, codigo, texto) {
    assert.equal(res.status, codigo);
    assert.match((await res.json()).error, texto);
}

test("autoriza a mesma origem e impede leitura por cache, CORS ou outra origem", async t => {
    const { enviar, origem } = await iniciar(t);
    const res = await enviar(exemplo, { Origin: origem });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.headers.get("access-control-allow-origin"), null);
    assert.equal(res.headers.get("x-powered-by"), null);
    await res.arrayBuffer();
    for (const headers of [{ Origin: "https://example.invalid" }, { Origin: "null" },
        { "Sec-Fetch-Site": "cross-site" }]) {
        await verificarErro(await enviar(exemplo, headers), 403, /origem local/);
    }
    const req = http.get(origem, { headers: { Host: "example.invalid" } });
    const [resposta] = await once(req, "response");
    assert.equal(resposta.statusCode, 403);
    resposta.resume();
});

test("a configuração pública anuncia o limite de upload efetivo e mantém a origem local", async t => {
    const { origem } = await iniciar(t, { arquivo: 4096 });
    const url = new URL("/configuracao", origem);
    const resposta = await fetch(url);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers.get("cache-control"), "no-store");
    assert.deepEqual(await resposta.json(), { limiteUpload: 4096 });
    const csp = resposta.headers.get("content-security-policy");
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /form-action 'self'/);
    await verificarErro(await fetch(url, { headers: { Origin: "https://example.invalid" } }), 403, /origem local/);
});

test("aceita o arquivo no limite exato e recusa excesso de arquivo, campos e envelope", async t => {
    const { enviar } = await iniciar(t, { arquivo: exemplo.length, campo: 8, envelope: 1024 });
    assert.equal((await enviar()).status, 200);
    await verificarErro(await enviar(Buffer.alloc(exemplo.length + 1)), 413, /20 MiB/);
    await verificarErro(await enviar(Buffer.alloc(exemplo.length + 1025)), 413, /20 MiB/);
    await verificarErro(await enviar(exemplo, {}, f => f.append("options", "x".repeat(9))), 413, /campos/);
    await verificarErro(await enviar(exemplo, {}, f => f.append("file", new Blob(["a"]), "b.docx")), 413, /único/);
});

test("trata multipart inválido, incompleto e opções malformadas sem detalhes privados", async t => {
    const { url, enviar } = await iniciar(t);
    for (const tipo of ["text/plain", "multipart/form-data", "multipart/form-data; boundary=abc"]) {
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": tipo }, body: "privado" });
        await verificarErro(res, 400, /formulário|inválidos/);
    }
    for (const valor of ["privado", "null", '{"title":123}']) {
        await verificarErro(await enviar(exemplo, {}, f => f.append("options", valor)), 400, /inválid/);
    }
});

for (const [limite, texto] of [["entradas", /partes/], ["expandido", /descompactado/],
    ["saida", /download/], ["rss", /memória/], ["processamentoMs", /demorou/]]) {
    test("aplica " + limite + " e recupera a vaga após a falha", async t => {
        const { enviar, limites } = await iniciar(t, { [limite]: 1 });
        await verificarErro(await enviar(), limite === "processamentoMs" ? 504 : 413, texto);
        limites[limite] = padrao[limite];
        assert.equal((await enviar()).status, 200);
    });
}

test("rejeita parte corrompida mesmo se o leitor não precisar dela", async t => {
    const { enviar } = await iniciar(t);
    const zip = await JSZip.loadAsync(exemplo);
    zip.file("word/media/ficticio", "conteudo-ficticio");
    const dados = await zip.generateAsync({ type: "nodebuffer" });
    dados[dados.indexOf("conteudo-ficticio")] ^= 1;
    await verificarErro(await enviar(dados), 400, /ler o DOCX/);
});

function abrirEnvio(url) {
    const req = http.request(url, { method: "POST", headers: {
        "Content-Type": "multipart/form-data; boundary=abc",
    } });
    req.on("error", () => {});
    req.write('--abc\r\nContent-Disposition: form-data; name="file"; filename="teste.docx"\r\n\r\ninicio');
    return req;
}

test("reserva a vaga no upload e encerra o envio lento", async t => {
    const { url, enviar } = await iniciar(t, { uploadMs: 400 });
    const req = abrirEnvio(url);
    const resposta = once(req, "response");
    await once(req.socket ?? (await once(req, "socket"))[0], "connect");
    await verificarErro(await enviar(), 503, /ocupado/);
    const [res] = await resposta;
    assert.equal(res.statusCode, 408);
    res.resume();
    req.destroy();
    assert.equal((await enviar()).status, 200);
});

async function recuperar(enviar) {
    for (let tentativa = 0; tentativa < 50; tentativa++) {
        const res = await enviar();
        if (res.status !== 503) return assert.equal(res.status, 200);
        await esperar(20);
    }
    assert.fail("Vaga retida");
}

test("libera a vaga quando o cliente interrompe o upload", async t => {
    const { url, enviar } = await iniciar(t);
    const req = abrirEnvio(url);
    await once(req, "socket");
    await verificarErro(await enviar(), 503, /ocupado/);
    req.destroy();
    await recuperar(enviar);
});

function observarFilho(t) {
    const fork = processos.fork;
    const { promise, resolve } = Promise.withResolvers();
    t.mock.method(processos, "fork", (...args) => {
        const filho = fork(...args);
        resolve(filho);
        return filho;
    });
    return promise;
}

for (const interromper of [true, false]) {
    test("encerra o processo e libera sua memória após " + (interromper ? "desconexão" : "expiração"), async t => {
        const iniciado = observarFilho(t);
        let primeiro = true;
        const { enviar, origem, url } = await iniciar(t, {}, (pedido, signal) => {
            if (!primeiro) return executar(pedido, signal);
            primeiro = false;
            return executar({ ...pedido, limites: { ...padrao, processamentoMs: interromper ? 5000 : 600 } },
                signal, require.resolve("../fixtures/ocupado"));
        });
        const body = new FormData();
        body.append("file", new Blob([exemplo]), "a.docx");
        const controle = new AbortController();
        const pendente = fetch(url, { method: "POST", body, signal: controle.signal });
        const filho = await iniciado;
        const fim = once(filho, "close");
        assert.equal((await fetch(origem)).status, 200);
        await verificarErro(await enviar(), 503, /ocupado/);
        if (interromper) {
            controle.abort();
            await assert.rejects(pendente, { name: "AbortError" });
        } else {
            await verificarErro(await pendente, 504, /demorou/);
        }
        assert.deepEqual(await fim, [null, "SIGKILL"]);
        assert.equal(filho.connected, false);
        assert.throws(() => process.kill(filho.pid, 0), { code: "ESRCH" });
        await recuperar(enviar);
    });
}

test("falha interna não expõe detalhes e permite novo download", async t => {
    let falhar = true;
    const { enviar } = await iniciar(t, {}, (...args) => {
        if (falhar) throw new Error("/privado/arquivo");
        return executar(...args);
    });
    const res = await enviar();
    assert.equal(res.status, 500);
    assert.doesNotMatch(await res.text(), /privado/);
    falhar = false;
    assert.equal((await enviar()).status, 200);
});

test("download interrompido libera a vaga e permite nova tentativa", async t => {
    let primeiro = true;
    const { url, enviar } = await iniciar(t, { downloadMs: 100 }, (...args) => {
        if (!primeiro) return executar(...args);
        primeiro = false;
        return { resultado: Buffer.alloc(8 * 1024 ** 2) };
    });
    const req = http.request(url, { method: "POST", headers: {
        "Content-Type": "multipart/form-data; boundary=abc",
    } });
    req.end('--abc\r\nContent-Disposition: form-data; name="file"; filename="teste.docx"\r\n\r\nabc\r\n--abc--\r\n');
    const [res] = await once(req, "response");
    assert.equal(res.statusCode, 200);
    res.destroy();
    await recuperar(enviar);
});

test("trata encerramento inesperado do processo sem expor o erro", async t => {
    const iniciado = observarFilho(t);
    const { enviar } = await iniciar(t, {}, (pedido, signal) =>
        executar(pedido, signal, require.resolve("../fixtures/ocupado")));
    const resposta = enviar();
    const filho = await iniciado;
    filho.kill("SIGTERM");
    await verificarErro(await resposta, 500, /processamento/);
});

test("valida opções versionadas e informa o campo incorreto antes de iniciar o processamento", async t => {
    let pedidos = 0;
    const { enviar } = await iniciar(t, {}, async () => {
        pedidos++;
        return { resultado: exemplo };
    });
    const opcoes = (config, dados) => ({ config: { versao: 1, ...config }, dados });
    const invalidas = [
        [{ extras: false }, /Campo desconhecido/],
        [opcoes({ versao: 2 }), /Versão de configuração/],
        [opcoes({ base: "nao-existe" }), /Perfil base/],
        [opcoes({ estilos: { corpo: { negrito: 0 } } }), /Negrito/],
        [opcoes({ estilos: { corpo: { tamanho: 11.333 } } }), /Tamanho/],
        [opcoes({ estilos: { corpo: { fonte: "Variável" } } }), /Fonte/],
        [opcoes({ estilos: { corpo: { cor: "FFFF0000" } } }), /Cor/],
        [opcoes({ estilos: { corpo: { primeiraLinha: 1, recuoFrances: 1 } } }), /um recuo/],
        [opcoes({ estilos: { corpo: { recuoDireito: 15 } } }), /[Oo]s recuos/],
        [opcoes({ estilos: { erro: {} } }), /Campo desconhecido/],
        [opcoes({ pagina: { formato: "a3", largura: 10 } }), /dimensões/],
        [opcoes({ pagina: { formato: "personalizado", largura: 7, altura: 8, margens: { esquerda: 5 } } }), /margens/],
        [opcoes({ pagina: { cabecalho: { texto: "Fictício" } } }), /Campo desconhecido/],
        [opcoes({ pagina: { formato: "personalizado", largura: 20, altura: 20, cabecalho: { distancia: 10 }, rodape: { distancia: 10 } } }), /distâncias/],
        [opcoes({}, null), /Dados do documento/],
        [opcoes({}, { autores: "a".repeat(241) }), /240 caracteres/],
        [opcoes({}, { autores: String.fromCharCode(0) }), /caracteres válidos/],
        [{ dados: { autores: "Fictício" } }, /configuração com versão/],
    ];
    for (const [dados, mensagem] of invalidas) {
        await verificarErro(await enviar(exemplo, {}, f => f.append("options", JSON.stringify(dados))), 400, mensagem);
    }
    assert.equal(pedidos, 0);
    const resposta = await enviar(exemplo, {}, f => f.append("options", JSON.stringify(opcoes({
        capa: false, estilos: { corpo: { negrito: false, primeiraLinha: 0 } },
    }))));
    assert.equal(resposta.status, 200);
    await resposta.arrayBuffer();
    assert.equal(pedidos, 1);
});

test("o teto de options comporta um perfil completo e textos no limite e conta bytes UTF-8", async t => {
    const { PREDEFINICOES, categorias, dadosDocumento } = require("../../public/configuracao");
    const config = structuredClone(PREDEFINICOES.abnt.configuracao);
    for (const id of Object.keys(categorias)) Object.assign(config.estilos[id], {
        fonte: "Times New Roman", tamanho: 71.5, recuoEsquerdo: 14.99, recuoDireito: 14.99,
        primeiraLinha: 9.99, recuoFrances: 0, antes: 143.5, depois: 143.5, entrelinhas: 3.95,
    });
    Object.assign(config.pagina, {
        formato: "personalizado", largura: 54.99, altura: 55, orientacao: "paisagem",
        margens: { superior: 9.99, direita: 8.15, inferior: 9.99, esquerda: 5.74 },
    });
    const maximoTextoUTF8 = "漢".repeat(240);
    const dados = Object.fromEntries(Object.keys(dadosDocumento).map(chave => [chave, maximoTextoUTF8]));
    const options = JSON.stringify({
        config, dados, title: maximoTextoUTF8, author: maximoTextoUTF8, institution: maximoTextoUTF8,
    });
    const tamanho = Buffer.byteLength(options);
    assert.ok(tamanho > options.length);
    assert.ok(tamanho < padrao.campo);
    const { enviar } = await iniciar(t);
    for (const limite of [tamanho, padrao.campo]) {
        const preenchido = options + " ".repeat(limite - tamanho);
        const resposta = await enviar(exemplo, {}, form => form.append("options", preenchido));
        assert.equal(resposta.status, 200, resposta.status === 200 ? undefined : (await resposta.json()).error);
        await resposta.arrayBuffer();
    }
    const acima = options + " ".repeat(padrao.campo - tamanho + 1);
    await verificarErro(await enviar(exemplo, {}, form => form.append("options", acima)), 413, /campos/);
});
