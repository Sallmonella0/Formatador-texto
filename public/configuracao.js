"use strict";

(() => {
    const fontes = [
        "Arial", "Times New Roman", "Calibri", "Cambria", "Georgia", "Verdana",
        "Tahoma", "Garamond", "Courier New",
    ];
    const alinhamentos = ["esquerda", "centro", "direita"];
    const papeis = {
        a4: { largura: 21, altura: 29.7 },
        a3: { largura: 29.7, altura: 42 },
        carta: { largura: 21.59, altura: 27.94 },
        oficio: { largura: 21.59, altura: 33.02 },
    };
    const categorias = {
        corpo: "Corpo", titulo: "Título", subtitulo: "Subtítulo",
        nivel1: "Título de nível 1", nivel2: "Título de nível 2", nivel3: "Título de nível 3",
        nivel4: "Título de nível 4", nivel5: "Título de nível 5", citacao: "Citação",
        referencias: "Referências", legendas: "Legendas", notas: "Notas",
    };
    const dadosDocumento = {
        titulo: "Título", subtitulo: "Subtítulo", autores: "Autor", instituicao: "Instituição",
        curso: "Curso", disciplina: "Disciplina", professor: "Professor", orientacao: "Orientação",
        coorientacao: "Coorientação", cidade: "Cidade", ano: "Ano", natureza: "Natureza do trabalho",
        tipo: "Tipo do trabalho", cabecalho: "Texto do cabeçalho", rodape: "Texto do rodapé",
    };
    const camposEstilo = {
        fonte: ["Fonte", fontes],
        tamanho: ["Tamanho (pt)", 6, 72, 0.5],
        cor: ["Cor", "cor"],
        negrito: ["Negrito", "booleano"],
        italico: ["Itálico", "booleano"],
        sublinhado: ["Sublinhado", "booleano"],
        tachado: ["Tachado", "booleano"],
        capitalizacao: ["Capitalização", ["original", "maiusculas", "versalete"]],
        alinhamento: ["Alinhamento", [...alinhamentos, "justificado"]],
        recuoEsquerdo: ["Recuo esquerdo (cm)", 0, 15, 0.01],
        recuoDireito: ["Recuo direito (cm)", 0, 15, 0.01],
        primeiraLinha: ["Primeira linha (cm)", 0, 10, 0.01],
        recuoFrances: ["Recuo francês (cm)", 0, 10, 0.01],
        antes: ["Espaço antes (pt)", 0, 144, 0.5],
        depois: ["Espaço depois (pt)", 0, 144, 0.5],
        entrelinhas: ["Entrelinhas", 0.5, 4, 0.05],
        orfasViuvas: ["Controle de órfãs e viúvas", "booleano"],
        manterProximo: ["Manter com o próximo", "booleano"],
        quebraAntes: ["Quebra de página antes", "booleano"],
    };
    const camposMargens = Object.fromEntries(
        Object.entries({ superior: "Superior", direita: "Direita", inferior: "Inferior", esquerda: "Esquerda" })
            .map(([lado, nome]) => [lado, ["Margem " + nome.toLowerCase() + " (cm)", 0, 15, 0.01]]),
    );
    const camposPagina = {
        formato: ["Formato do papel", [...Object.keys(papeis), "personalizado"]],
        largura: ["Largura do papel (cm)", 7, 55, 0.01],
        altura: ["Altura do papel (cm)", 7, 55, 0.01],
        orientacao: ["Orientação da página", ["retrato", "paisagem"]],
        espelhadas: ["Margens espelhadas", "booleano"],
    };
    const camposFaixa = {
        ativo: ["Exibir texto", "booleano"],
        alinhamento: ["Alinhamento do texto", alinhamentos],
        distancia: ["Distância da borda (cm)", 0, 10, 0.01],
    };
    const camposNumeracao = {
        ativa: ["Numerar páginas", "booleano"],
        posicao: ["Posição do número", ["cabecalho", "rodape"]],
        alinhamento: ["Alinhamento do número", alinhamentos],
        inicio: ["Número inicial", 0, 9999, 1],
        primeiraPagina: ["Mostrar número na primeira página", "booleano"],
    };
    const estiloComum = {
        fonte: "Times New Roman", tamanho: 12, cor: "000000", negrito: false, italico: false,
        sublinhado: false, tachado: false, capitalizacao: "original", alinhamento: "esquerda",
        recuoEsquerdo: 0, recuoDireito: 0, primeiraLinha: 1.27, recuoFrances: 0,
        antes: 0, depois: 0, entrelinhas: 1.5, orfasViuvas: true, manterProximo: false, quebraAntes: false,
    };

    function predefinicao(base, opcoes) {
        const { fonte, tamanho, entrelinhas, margens, citacao, titulos = {}, numeracao = {}, capa = true } = opcoes;
        const comum = { ...estiloComum, fonte, tamanho, entrelinhas };
        const destaque = { ...comum, primeiraLinha: 0, negrito: true, manterProximo: true, ...titulos };
        const estilos = {
            corpo: comum,
            titulo: { ...destaque, tamanho: tamanho + 2, alinhamento: "centro" },
            subtitulo: { ...destaque, negrito: false, italico: true, alinhamento: "centro" },
            ...Object.fromEntries([1, 2, 3, 4, 5].map(nivel => ["nivel" + nivel, { ...destaque }])),
            citacao: { ...comum, primeiraLinha: 0, ...citacao },
            referencias: { ...comum, primeiraLinha: 0, recuoFrances: 1.27 },
            legendas: { ...comum, primeiraLinha: 0, tamanho: Math.max(6, tamanho - 2), italico: true },
            notas: { ...comum, primeiraLinha: 0, tamanho: Math.max(6, tamanho - 2), entrelinhas: 1 },
        };
        return {
            versao: 1, base, estilos, capa, folhaRosto: false,
            pagina: {
                formato: "a4", ...papeis.a4, orientacao: "retrato", espelhadas: false,
                margens: { superior: 2.54, direita: 2.54, inferior: 2.54, esquerda: 2.54, ...margens },
                cabecalho: { ativo: false, alinhamento: "direita", distancia: 1.27 },
                rodape: { ativo: false, alinhamento: "centro", distancia: 1.27 },
                numeracao: { ativa: true, posicao: "rodape", alinhamento: "centro", inicio: 1, primeiraPagina: false, ...numeracao },
            },
        };
    }
    const definicoes = {
        abnt: ["ABNT", "Trabalhos acadêmicos · Predefinição parcial", {
            fonte: "Times New Roman", tamanho: 12, entrelinhas: 1.5,
            margens: { superior: 3, direita: 2, inferior: 2, esquerda: 3 },
            citacao: { tamanho: 10, entrelinhas: 1, recuoEsquerdo: 4 },
            titulos: { antes: 12, depois: 6 },
        }],
        apa: ["APA", "Artigos científicos · Predefinição parcial", {
            fonte: "Arial", tamanho: 11, entrelinhas: 2, citacao: { recuoEsquerdo: 1.27 },
        }],
        tecnico: ["Relatório técnico", "Relatórios e registros de campo", {
            fonte: "Cambria", tamanho: 11, entrelinhas: 1.25, citacao: { recuoEsquerdo: 1 },
            titulos: { antes: 12, depois: 6 }, numeracao: { primeiraPagina: true },
        }],
        profissional: ["Documento profissional", "Comunicados e documentos de trabalho", {
            fonte: "Calibri", tamanho: 11, entrelinhas: 1.15, citacao: { recuoEsquerdo: 1 },
            capa: false, numeracao: { ativa: false },
        }],
        escolar: ["Escolar", "Atividades e trabalhos escolares", {
            fonte: "Arial", tamanho: 12, entrelinhas: 1.5, citacao: { recuoEsquerdo: 1.5 },
        }],
        custom: ["Personalizado", "Textos gerais · Base para personalização", {
            fonte: "Calibri", tamanho: 13, entrelinhas: 2, citacao: { recuoEsquerdo: 1.27 },
        }],
    };
    const predefinicoes = Object.fromEntries(Object.entries(definicoes).map(([id, [nome, descricao, opcoes]]) =>
        [id, { nome, descricao, configuracao: predefinicao(id, opcoes) }],
    ));

    function congelar(valor) {
        if (valor && typeof valor === "object") {
            Object.values(valor).forEach(congelar);
            Object.freeze(valor);
        }
        return valor;
    }

    function validarObjeto(valor, chaves, nome) {
        if (!valor || typeof valor !== "object" || Array.isArray(valor)) {
            throw new Error(nome + " deve ser um objeto.");
        }
        for (const chave of Object.keys(valor)) {
            if (!Object.hasOwn(chaves, chave)) throw new Error("Campo desconhecido em " + nome + ".");
        }
    }

    function validarCampo(valor, [nome, regra, maximo, passo], contexto = "") {
        const rotulo = contexto ? contexto + " · " + nome : nome;
        if (regra === "booleano" && typeof valor === "boolean") return valor;
        if (regra === "cor" && typeof valor === "string" && /^[\da-f]{6}$/i.test(valor)) return valor.toUpperCase();
        if (Array.isArray(regra) && regra.includes(valor)) return valor;
        if (typeof regra === "number") {
            if (Number.isFinite(valor) && valor >= regra && valor <= maximo &&
                Math.abs(valor / passo - Math.round(valor / passo)) < 1e-7) return valor;
            throw new Error(rotulo + " deve estar entre " + regra + " e " + maximo + " em passos de " + passo + ".");
        }
        throw new Error("Valor inválido para " + rotulo + ".");
    }

    function combinar(padrao, entrada, esquema, contexto) {
        validarObjeto(entrada, esquema, contexto);
        return Object.fromEntries(Object.entries(padrao).map(([chave, valor]) =>
            [chave, Object.hasOwn(entrada, chave) ? validarCampo(entrada[chave], esquema[chave], contexto) : valor],
        ));
    }

    function dimensoesDaPagina(pagina) {
        return pagina.orientacao === "paisagem"
            ? { largura: pagina.altura, altura: pagina.largura }
            : { largura: pagina.largura, altura: pagina.altura };
    }

    function resolverPagina(padrao, entrada) {
        const { margens = {}, cabecalho = {}, rodape = {}, numeracao = {}, ...papel } = entrada;
        const { margens: margensBase, cabecalho: cabecalhoBase, rodape: rodapeBase, numeracao: numeracaoBase, ...base } = padrao;
        const formato = Object.hasOwn(papel, "formato") ? papel.formato : base.formato;
        const dimensoes = Object.hasOwn(papeis, formato) ? papeis[formato] : {};
        const pagina = combinar({ ...base, ...dimensoes }, papel, camposPagina, "Página");
        if (pagina.largura > pagina.altura ||
            (Object.hasOwn(papeis, formato) && (pagina.largura !== dimensoes.largura || pagina.altura !== dimensoes.altura))) {
            throw new Error("Use as dimensões do formato escolhido ou selecione papel personalizado com largura menor ou igual à altura.");
        }
        return Object.assign(pagina, {
            margens: combinar(margensBase, margens, camposMargens, "Margens"),
            cabecalho: combinar(cabecalhoBase, cabecalho, camposFaixa, "Cabeçalho"),
            rodape: combinar(rodapeBase, rodape, camposFaixa, "Rodapé"),
            numeracao: combinar(numeracaoBase, numeracao, camposNumeracao, "Numeração"),
        });
    }

    function resolverConfiguracao(entrada) {
        validarObjeto(entrada, { versao: 1, base: 1, estilos: 1, pagina: 1, capa: 1, folhaRosto: 1 }, "Configuração");
        const { versao, base = "abnt", estilos = {}, pagina = {}, capa, folhaRosto } = entrada;
        if (versao !== 1) throw new Error("Versão de configuração inválida. Use a versão 1.");
        if (typeof base !== "string" || !Object.hasOwn(predefinicoes, base)) throw new Error("Perfil base inválido.");
        const padrao = predefinicoes[base].configuracao;
        validarObjeto(estilos, categorias, "Estilos");
        validarObjeto(pagina, { ...camposPagina, margens: 1, cabecalho: 1, rodape: 1, numeracao: 1 }, "Página");
        const resolvida = resolverPagina(padrao.pagina, pagina);
        const { largura, altura } = dimensoesDaPagina(resolvida);
        const { esquerda, direita, superior, inferior } = resolvida.margens;
        const larguraUtil = largura - esquerda - direita;
        if (larguraUtil < 2 || altura - superior - inferior < 2) {
            throw new Error("As margens devem deixar pelo menos 2 cm de largura e altura úteis.");
        }
        if (altura - resolvida.cabecalho.distancia - resolvida.rodape.distancia < 2) {
            throw new Error("As distâncias de cabeçalho e rodapé devem deixar pelo menos 2 cm entre si.");
        }
        const estilosResolvidos = Object.fromEntries(Object.entries(categorias).map(([id, nome]) => {
            const estilo = combinar(padrao.estilos[id], Object.hasOwn(estilos, id) ? estilos[id] : {}, camposEstilo, nome);
            if (estilo.primeiraLinha && estilo.recuoFrances) {
                throw new Error(nome + " deve usar apenas um recuo: primeira linha ou francês.");
            }
            if (larguraUtil - estilo.recuoEsquerdo - estilo.recuoDireito -
                Math.max(estilo.primeiraLinha, estilo.recuoFrances) < 1) {
                throw new Error("Os recuos de " + nome + " devem deixar pelo menos 1 cm útil para o texto.");
            }
            return [id, estilo];
        }));
        return {
            versao, base, estilos: estilosResolvidos, pagina: resolvida,
            capa: capa === undefined ? padrao.capa : validarCampo(capa, ["Capa", "booleano"]),
            folhaRosto: folhaRosto === undefined ? padrao.folhaRosto : validarCampo(folhaRosto, ["Folha de rosto", "booleano"]),
        };
    }

    function validarDadosDocumento(entrada) {
        validarObjeto(entrada, dadosDocumento, "Dados do documento");
        const invalidos = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u;
        return Object.fromEntries(Object.entries(entrada).map(([id, valor]) => {
            if (typeof valor !== "string" || valor.length > 240 || invalidos.test(valor)) {
                throw new Error(dadosDocumento[id] + " deve ter até 240 caracteres válidos.");
            }
            return [id, valor];
        }));
    }

    const api = congelar({
        PREDEFINICOES: predefinicoes, categorias, papeis, dadosDocumento,
        camposEstilo, camposMargens, camposPagina, camposFaixa, camposNumeracao,
        dimensoesDaPagina, resolverConfiguracao, validarDadosDocumento, validarObjeto,
    });
    if (typeof module === "object" && module.exports) module.exports = api;
    else globalThis.FormareConfig = api;
})();
