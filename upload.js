const busboy = require("busboy");

function lerOpcoes(valor) {
    const opcoes = JSON.parse(valor ?? "{}");
    if (!opcoes || typeof opcoes !== "object" || Array.isArray(opcoes)) return null;
    const { style = "abnt", title = "", author = "", institution = "" } = opcoes;
    if (!["abnt", "apa", "custom"].includes(style)) return null;
    if (![title, author, institution].every(campo => typeof campo === "string")) return null;
    return { style, title, author, institution };
}

const excessivo = { status: 413, error: "Envie um único DOCX de até 20 MiB e reduza os campos do formulário." };
const invalido = { status: 400, error: "Arquivo ou opções inválidos." };

async function receber(req, limites, signal) {
    if (!req.is("multipart/form-data")) {
        return { status: 400, error: "Envie o arquivo em um formulário multipart." };
    }
    const maximo = limites.arquivo + limites.envelope;
    if (Number(req.headers["content-length"]) > maximo) return excessivo;
    const form = busboy({
        headers: req.headers,
        limits: { files: 1, fields: 1, fileSize: limites.arquivo + 1, fieldSize: limites.campo + 1 },
    });
    let total = 0, tamanho = 0, nome, opcoes;
    const arquivo = Buffer.alloc(Math.min(Number(req.headers["content-length"]) || maximo, limites.arquivo));
    return new Promise(resolve => {
        const prazo = setTimeout(() => terminar({
            status: 408, error: "O tempo de envio acabou. Envie o arquivo novamente.",
        }), limites.uploadMs);
        function contar(bloco) {
            total += bloco.length;
            if (total > maximo) exceder();
        }
        function terminar(valor) {
            clearTimeout(prazo);
            req.off("data", contar);
            req.off("error", interromper);
            signal.removeEventListener("abort", interromper);
            req.unpipe(form);
            queueMicrotask(() => form.destroy());
            resolve(valor);
        }
        const interromper = () => terminar({ status: 400, error: "Envio interrompido. Tente novamente." });
        const exceder = () => terminar(excessivo);
        signal.addEventListener("abort", interromper);
        req.once("error", interromper);
        req.on("data", contar);
        form.on("filesLimit", exceder);
        form.on("fieldsLimit", exceder);
        form.on("error", () => terminar(invalido));
        form.on("field", (campo, valor, info) => {
            if (info.valueTruncated) return exceder();
            if (campo === "options") opcoes = valor;
        });
        form.on("file", (campo, fluxo, info) => {
            fluxo.on("error", interromper);
            if (campo === "file") nome = info.filename;
            fluxo.on("data", bloco => {
                tamanho += bloco.copy(arquivo, tamanho);
            });
            fluxo.on("limit", exceder);
        });
        form.on("finish", () => {
            if (!nome) return terminar({ status: 400, error: "Nenhum arquivo enviado." });
            if (!/\.docx$/i.test(nome)) return terminar({ status: 400, error: "Selecione um arquivo .docx." });
            try {
                const dados = lerOpcoes(opcoes);
                if (!dados) return terminar({ status: 400, error: "Opções de formatação inválidas." });
                terminar({ arquivo: arquivo.subarray(0, tamanho), opcoes: dados });
            } catch {
                terminar(invalido);
            }
        });
        req.pipe(form);
    });
}

module.exports = { receber };
