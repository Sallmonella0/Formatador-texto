const { validarPacote, LimitePacote } = require("./pacote");
const { analisarDocx } = require("./analisarDocx");
const { formatDocx } = require("./formatDocx");

async function processar({ arquivo, opcoes, limites }, gerar = formatDocx) {
    let paragrafos;
    try {
        const pacote = await validarPacote(arquivo, limites);
        paragrafos = await analisarDocx(pacote);
    } catch (erro) {
        if (erro instanceof LimitePacote) {
            return { status: 413, error: "O DOCX excede o limite de partes ou de tamanho descompactado." };
        }
        return { status: 400, error: "Não foi possível ler o DOCX. Verifique se o arquivo é válido e está íntegro." };
    }
    if (!paragrafos.some(p => p.texto.trim())) {
        return { status: 400, error: "O documento não contém texto." };
    }
    try {
        const resultado = await gerar(paragrafos, opcoes.style, opcoes);
        if (resultado.length > limites.saida) {
            return { status: 413, error: "O documento gerado excede o limite de download." };
        }
        return { resultado };
    } catch {
        return { status: 500, error: "Não foi possível gerar o documento." };
    }
}

async function responder(pedido, canal = process) {
    const verificar = () => {
        if (process.resourceUsage().maxRSS * 1024 > pedido.limites.rss) process.exit(42);
    };
    verificar();
    const monitor = setInterval(verificar, pedido.limites.amostraMs);
    try {
        const resposta = await processar(pedido);
        verificar();
        canal.send(resposta, () => canal.disconnect());
    } finally {
        clearInterval(monitor);
    }
}

if (require.main === module) process.once("message", responder);

module.exports = { processar, responder };
