const path = require("node:path");
const express = require("express");
const { executar } = require("./isolamento");
const { rotaFormatar } = require("./http/formatar");
const { erro } = require("./http/respostas");
const padrao = require("./limites");

function criarApp(limites = padrao, processar = executar) {
    const app = express();
    app.disable("x-powered-by");
    app.disable("etag");
    app.use((req, res, next) => {
        const host = req.headers.host;
        const porta = req.socket.localPort;
        const origem = req.headers.origin;
        res.set("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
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

    app.get("/configuracao", (req, res) => {
        res.set("Cache-Control", "no-store").json({ limiteUpload: limites.arquivo });
    });
    app.post(["/formatar", "/analisar"], rotaFormatar(limites, processar));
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
    const porta = Number(process.env.FORMARE_PORT ?? 3001);
    if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
        throw new Error("FORMARE_PORT deve ser uma porta inteira entre 1 e 65535.");
    }
    app.listen(porta, "127.0.0.1", () => console.log(`FORMARE em http://127.0.0.1:${porta}`));
}
