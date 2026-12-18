const { resolverConfiguracao, validarDadosDocumento, validarObjeto } = require("../public/configuracao");

function validarProtecao(protecao) {
    validarObjeto(protecao, { regioes: 1, secoes: 1, novaCapa: 1, novaFolhaRosto: 1 }, "Proteção");
    const { regioes = {}, secoes = [], novaCapa = "manter", novaFolhaRosto = "manter" } = protecao;
    if (!regioes || typeof regioes !== "object" || Array.isArray(regioes) ||
        Object.entries(regioes).some(([id, valor]) =>
            !/^regiao-(0|[1-9]\d{0,7})$/u.test(id) || !["original", "formatar"].includes(valor))) {
        throw new Error("Regiões protegidas inválidas.");
    }
    if (!Array.isArray(secoes) || secoes.some(id => typeof id !== "string" || !/^secao-(0|[1-9]\d{0,7})$/u.test(id)) ||
        new Set(secoes).size !== secoes.length) {
        throw new Error("Seções protegidas inválidas.");
    }
    if (![novaCapa, novaFolhaRosto].every(valor => ["manter", "adicionar"].includes(valor))) {
        throw new Error("Escolha de geração das folhas iniciais inválida.");
    }
    return { regioes, secoes, novaCapa, novaFolhaRosto };
}

function lerOpcoes(valor) {
    let opcoes;
    try {
        opcoes = JSON.parse(valor ?? "{}");
    } catch {
        throw new Error("Envie as opções de formatação como JSON válido.");
    }
    validarObjeto(opcoes, { style: 1, title: 1, author: 1, institution: 1, config: 1, dados: 1, modo: 1, revisao: 1, revisaoDocumento: 1, protecao: 1 }, "Opções");
    const { style = "abnt", title = "", author = "", institution = "", config, dados } = opcoes;
    if (!["abnt", "apa", "custom"].includes(style)) throw new Error("Estilo legado inválido.");
    if (![title, author, institution].every(campo => typeof campo === "string")) {
        throw new Error("Título, autor e instituição devem ser textos.");
    }
    const { modo = "completo", revisao = {}, revisaoDocumento, protecao } = opcoes;
    if ((revisaoDocumento !== undefined || protecao !== undefined) &&
        (typeof revisaoDocumento !== "string" || !/^[a-f0-9]{64}$/u.test(revisaoDocumento))) {
        throw new Error("Identificador de revisão inválido.");
    }
    if (!["conservador", "academico", "completo"].includes(modo)) throw new Error("Modo inválido.");
    if (!revisao || typeof revisao !== "object" || Array.isArray(revisao) ||
        Object.keys(revisao).length > 100 || Object.entries(revisao).some(([id, escolha]) =>
            !/^(0|[1-9]\d{0,7})$/u.test(id) || !["original", "corpo", "nivel1", "nivel2", "nivel3"].includes(escolha))) {
        throw new Error("Revisão inválida.");
    }
    if (config === undefined) {
        if (opcoes.modo !== undefined || opcoes.revisao !== undefined || revisaoDocumento !== undefined) throw new Error("O modo exige configuração com versão.");
        if (dados !== undefined) throw new Error("Os dados do documento exigem uma configuração com versão.");
        return { style, title, author, institution };
    }
    // Validar sem perder a distinção entre ausência, zero e falso.
    resolverConfiguracao(config);
    return {
        style, title, author, institution, config, modo, revisao, revisaoDocumento,
        protecao: protecao === undefined ? undefined : validarProtecao(protecao),
        dados: validarDadosDocumento({ titulo: title, autores: author, instituicao: institution, ...validarDadosDocumento(dados === undefined ? {} : dados) }),
    };
}

module.exports = { lerOpcoes };
