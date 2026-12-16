const path = require("node:path");
const { finished } = require("node:stream/promises");
const express = require("express");
const { executar } = require("./isolamento");
const { receber } = require("./upload");
const padrao = require("./limites");

function erro(req, res, status, error) {
    if (res.destroyed || res.headersSent) return res.destroy();
    // Descartar o restante sem reter o corpo nem cortar a resposta HTTP.
    if (!req.complete) {
        const prazo = setTimeout(() => req.destroy(), 1000);
        req.once("close", () => clearTimeout(prazo));
        req.resume();
    }
    res.status(status).json({ error });
}

function criarApp(limites = padrao, processar = executar) {
    const app = express();
    let ativos = 0;
    app.disable("x-powered-by");
    app.disable("etag");
    app.use((req, res, next) => {
        const host = req.headers.host;
        const porta = req.socket.localPort;
        const origem = req.headers.origin;
        res.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
        res.set("X-Content-Type-Options", "nosniff");
        res.set("Referrer-Policy", "no-referrer");
        if (!["localhost:" + porta, "127.0.0.1:" + porta].includes(host) ||
            (origem !== undefined && origem !== "http://" + host) ||
            req.headers["sec-fetch-site"] === "cross-site") {
            return erro(req, res, 403, "Acesse a aplicação pela origem local.");
        }
        next();
    });
    app.use("/public", express.static(path.join(__dirname, "public")));
    app.get(["/", "/index.html"], (req, res) => res.sendFile(path.join(__dirname, "index.html")));
    app.get("/script.js", (req, res) => res.sendFile(path.join(__dirname, "script.js")));

    app.post("/formatar", async (req, res) => {
        res.set("Cache-Control", "no-store");
        if (ativos >= limites.simultaneos) {
            return erro(req, res, 503, "Servidor ocupado. Tente novamente em instantes.");
        }
        ativos++;
        const controle = new AbortController();
        res.once("close", () => controle.abort());
        try {
            const pedido = await receber(req, limites, controle.signal).catch(() => ({
                status: 400, error: "Não foi possível ler o formulário.",
            }));
            if (controle.signal.aborted) return;
            if (pedido.error) return erro(req, res, pedido.status, pedido.error);
            const resposta = await processar({ ...pedido, limites }, controle.signal);
            if (controle.signal.aborted) return;
            if (resposta.error) return erro(req, res, resposta.status, resposta.error);

            const prazo = setTimeout(() => res.destroy(), limites.downloadMs);
            try {
                res.attachment("formatado.docx").send(resposta.resultado);
                await finished(res, { cleanup: true });
            } finally {
                clearTimeout(prazo);
            }
        } catch {
            erro(req, res, 500, "Não foi possível concluir a formatação e o download.");
        } finally {
            ativos--;
        }
    });
    app.use((err, req, res, next) => {
        if (res.headersSent) return res.destroy();
        if (err.status === 404) return next();
        erro(req, res, 400, "Requisição inválida.");
    });
    return app;
}

const app = criarApp();
module.exports = app;
module.exports.criarApp = criarApp;

if (require.main === module) {
    app.listen(3001, "127.0.0.1", () => console.log("Servidor em http://127.0.0.1:3001"));
}
