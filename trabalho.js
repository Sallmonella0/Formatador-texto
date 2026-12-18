const { createHash } = require("node:crypto");
const { validarPacote, LimitePacote, ErroPacote } = require("./pacote");
const { abrir, editar } = require("./preservar");
const { formatDocx } = require("./formatDocx");

function revisaoValida(opcoes, diagnostico) {
    const { revisaoDocumento, revisao = {}, protecao } = opcoes;
    if (revisaoDocumento !== undefined && revisaoDocumento !== diagnostico.revisaoDocumento) return false;
    const ids = itens => new Set(itens.map(item => String(item.id)));
    const ambiguidades = ids(diagnostico.ambiguidades);
    if (Object.keys(revisao).some(id => !ambiguidades.has(id))) return false;
    if (!protecao) return true;
    const regioes = ids(diagnostico.regioes);
    const secoes = ids(diagnostico.secoes);
    return Object.keys(protecao.regioes).every(id => regioes.has(id)) &&
        protecao.secoes.every(id => secoes.has(id)) &&
        (protecao.novaCapa !== "adicionar" || diagnostico.regioes.some(r => r.tipo === "capa")) &&
        (protecao.novaFolhaRosto !== "adicionar" || diagnostico.regioes.some(r => r.tipo === "folhaRosto"));
}

async function processar({ arquivo, opcoes, limites, analisar }, gerar = formatDocx) {
    let gerando = false;
    try {
        const pacote = await validarPacote(arquivo, limites);
        const revisaoDocumento = createHash("sha256").update(arquivo).digest("hex");
        const entrada = await abrir(pacote, revisaoDocumento);
        if (analisar) return { diagnostico: entrada.diagnostico };
        if (!revisaoValida(opcoes, entrada.diagnostico)) {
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
