const { resolverConfiguracao, validarDadosDocumento, validarObjeto } = require("../public/configuracao");

function lerOpcoes(valor) {
    let opcoes;
    try {
        opcoes = JSON.parse(valor ?? "{}");
    } catch {
        throw new Error("Envie as opções de formatação como JSON válido.");
    }
    validarObjeto(opcoes, { style: 1, title: 1, author: 1, institution: 1, config: 1, dados: 1 }, "Opções");
    const { style = "abnt", title = "", author = "", institution = "", config, dados } = opcoes;
    if (!["abnt", "apa", "custom"].includes(style)) throw new Error("Estilo legado inválido.");
    if (![title, author, institution].every(campo => typeof campo === "string")) {
        throw new Error("Título, autor e instituição devem ser textos.");
    }
    if (config === undefined) {
        if (dados !== undefined) throw new Error("Os dados do documento exigem uma configuração com versão.");
        return { style, title, author, institution };
    }
    return {
        style, title, author, institution,
        config: resolverConfiguracao(config),
        dados: validarDadosDocumento({ titulo: title, autores: author, instituicao: institution, ...validarDadosDocumento(dados === undefined ? {} : dados) }),
    };
}

module.exports = { lerOpcoes };
