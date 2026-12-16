const path = require("node:path");
const { Writable } = require("node:stream");
const cors = require("cors");
const express = require("express");
const { formidable, multipart } = require("formidable");
const { analisarDocx } = require("./analisarDocx");
const { formatDocx } = require("./formatDocx");

const app = express();
const PORT = 3001;
const LIMITE = 20 * 1024 * 1024;
app.use(cors());
app.use("/public", express.static(path.join(__dirname, "public")));
app.get(["/", "/index.html"], (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/script.js", (req, res) => res.sendFile(path.join(__dirname, "script.js")));

function lerOpcoes(valor) {
    const opcoes = JSON.parse(valor ?? "{}");
    if (!opcoes || typeof opcoes !== "object" || Array.isArray(opcoes)) return null;
    const { style = "abnt", title = "", author = "", institution = "" } = opcoes;
    if (!["abnt", "apa", "custom"].includes(style)) return null;
    if (![title, author, institution].every(campo => typeof campo === "string")) return null;
    return { style, title, author, institution };
}

app.post("/formatar", async (req, res) => {
    if (!req.is("multipart/form-data")) {
        return res.status(400).json({ error: "Envie o arquivo em um formulário multipart." });
    }

    // Um único arquivo por requisição, sem criar cópias temporárias em disco.
    const partes = [];
    const form = formidable({
        enabledPlugins: [multipart],
        maxFiles: 1,
        maxFileSize: LIMITE,
        maxFieldsSize: 64 * 1024,
        fileWriteStreamHandler: () => new Writable({
            write(chunk, encoding, done) {
                partes.push(chunk);
                done();
            },
        }),
    });

    let opcoes;
    try {
        const [fields, files] = await form.parse(req);
        const arquivo = files.file?.[0];
        if (!arquivo) return res.status(400).json({ error: "Nenhum arquivo enviado." });
        if (!/\.docx$/i.test(arquivo.originalFilename)) {
            return res.status(400).json({ error: "Selecione um arquivo .docx." });
        }
        opcoes = lerOpcoes(fields.options?.[0]);
    } catch (erro) {
        if (erro.httpCode === 413) {
            return res.status(413).json({ error: "Envie um único arquivo de até 20 MiB." });
        }
        return res.status(400).json({ error: "Arquivo ou opções inválidos." });
    }
    if (!opcoes) return res.status(400).json({ error: "Opções de formatação inválidas." });

    let paragrafos;
    try {
        paragrafos = await analisarDocx(Buffer.concat(partes));
    } catch {
        return res.status(400).json({ error: "Documento DOCX inválido ou corrompido." });
    }
    if (!paragrafos.some(p => p.texto.trim())) {
        return res.status(400).json({ error: "O documento não contém texto." });
    }

    try {
        const resultado = await formatDocx(paragrafos, opcoes.style, opcoes);
        return res.attachment("formatado.docx").send(resultado);
    } catch {
        return res.status(500).json({ error: "Não foi possível gerar o documento." });
    }
});

module.exports = app;

if (require.main === module) {
    app.listen(PORT, () => console.log('Servidor em http://localhost:' + PORT));
}
