const { validarPacote, LimitePacote, ErroPacote } = require("./pacote");
const { abrir, editar } = require("./preservar");
const { formatDocx } = require("./formatDocx");

async function processar({ arquivo, opcoes, limites, analisar }, gerar = formatDocx) {
    let gerando = false;
    try {
        const entrada = await abrir(await validarPacote(arquivo, limites));
        if (analisar) return { diagnostico: entrada.diagnostico };
        const ids = new Set(entrada.diagnostico.ambiguidades.map(item => String(item.id)));
        if (Object.keys(opcoes.revisao || {}).some(id => !ids.has(id))) {
            return { status: 400, error: "Revisão incompatível. Analise novamente este documento." };
        }
        gerando = true;
        const resultado = await editar(entrada, opcoes, gerar);
        if (resultado.length > limites.saida) {
            return { status: 413, error: "O documento gerado excede o limite de download." };
        }
        await validarPacote(resultado, limites);
        return { resultado };
    } catch (erro) {
        if (erro instanceof LimitePacote) {
            return { status: 413, error: "O DOCX excede o limite de partes ou de tamanho descompactado." };
        }
        if (erro instanceof ErroPacote) return { status: 400, error: erro.message };
        if (gerando) return { status: 500, error: "Não foi possível gerar o documento." };
        return { status: 400, error: "Não foi possível ler o DOCX. Verifique se o arquivo é válido e está íntegro." };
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
