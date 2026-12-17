const { finished } = require("node:stream/promises");
const { receber } = require("../upload");
const { erro } = require("./respostas");

function rotaFormatar(limites, processar) {
    let ativos = 0;
    return async (req, res) => {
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
            const resposta = await processar({ ...pedido, limites, analisar: req.path.toLowerCase().replace(/\/$/u, "") === "/analisar" }, controle.signal);
            if (controle.signal.aborted) return;
            if (resposta.error) return erro(req, res, resposta.status, resposta.error);

            const prazo = setTimeout(() => res.destroy(), limites.downloadMs);
            try {
                if (resposta.diagnostico) res.json(resposta.diagnostico);
                else res.attachment("formatado.docx").send(resposta.resultado);
                await finished(res, { cleanup: true });
            } finally {
                clearTimeout(prazo);
            }
        } catch {
            erro(req, res, 500, "Não foi possível concluir a formatação e o download.");
        } finally {
            ativos--;
        }
    };
}

module.exports = { rotaFormatar };
