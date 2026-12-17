"use strict";

(() => {
    const {
        PREDEFINICOES, categorias, papeis, camposEstilo, camposMargens, camposPagina, camposFaixa,
        camposNumeracao, resolverConfiguracao,
    } = globalThis.FormareConfig;
    const porId = id => document.getElementById(id);
    const editor = porId("editor");
    const seletor = porId("style-category");
    const textoAmostra = porId("sample-text");
    const nomes = {
        a4: "A4", a3: "A3", carta: "Carta", oficio: "Ofício", personalizado: "Personalizado",
        retrato: "Retrato", paisagem: "Paisagem", esquerda: "Esquerda", centro: "Centro",
        direita: "Direita", justificado: "Justificado", original: "Original",
        maiusculas: "Maiúsculas", versalete: "Versalete", cabecalho: "Cabeçalho", rodape: "Rodapé",
    };
    const tipografia = Object.keys(camposEstilo).slice(0, 8);
    const paragrafos = Object.keys(camposEstilo).slice(8);
    let rascunho;
    let referencia;
    let opcoes;
    let editados;

    for (const [id, nome] of Object.entries(categorias)) seletor.add(new Option(nome, id));

    function campo(objeto, chave, esquema, prefixo) {
        const [nome, regra, maximo, passo] = esquema;
        const id = prefixo + "-" + chave;
        const rotulo = document.createElement("label");
        rotulo.htmlFor = id;
        rotulo.textContent = nome;
        const controle = document.createElement(Array.isArray(regra) ? "select" : "input");
        controle.id = id;
        if (Array.isArray(regra)) {
            for (const valor of regra) controle.add(new Option(nomes[valor] || valor, valor));
            controle.value = objeto[chave];
        } else if (regra === "booleano") {
            controle.type = "checkbox";
            controle.checked = objeto[chave];
        } else if (regra === "cor") {
            controle.type = "color";
            controle.value = "#" + objeto[chave];
        } else {
            controle.type = "number";
            controle.required = true;
            controle.min = regra;
            controle.max = maximo;
            controle.step = passo;
            controle.value = objeto[chave];
        }
        controle.addEventListener("input", () => {
            const grupo = prefixo === "estilo" ? seletor.value : prefixo;
            editados.add(grupo + "." + chave);
            if (regra === "booleano") objeto[chave] = controle.checked;
            else if (regra === "cor") objeto[chave] = controle.value.slice(1).toUpperCase();
            else if (typeof regra === "number") objeto[chave] = controle.valueAsNumber;
            else objeto[chave] = controle.value;
            if (id === "pagina-formato" && Object.hasOwn(papeis, objeto.formato)) {
                Object.assign(objeto, papeis[objeto.formato]);
                porId("pagina-largura").value = objeto.largura;
                porId("pagina-altura").value = objeto.altura;
            }
            if ((chave === "primeiraLinha" || chave === "recuoFrances") && objeto[chave] > 0) {
                const outro = chave === "primeiraLinha" ? "recuoFrances" : "primeiraLinha";
                objeto[outro] = 0;
                porId("estilo-" + outro).value = 0;
            }
            atualizar();
        });
        rotulo.append(controle);
        return rotulo;
    }

    function campos(objeto, esquema, prefixo, chaves = Object.keys(esquema)) {
        return chaves.map(chave => campo(objeto, chave, esquema[chave], prefixo));
    }

    function grupo(nome, controles) {
        const conjunto = document.createElement("fieldset");
        const titulo = document.createElement("legend");
        titulo.textContent = nome;
        conjunto.append(titulo, ...controles);
        return conjunto;
    }

    function renderizar() {
        const estilo = rascunho.estilos[seletor.value];
        const pagina = rascunho.pagina;
        porId("editor-texto").querySelector(".editor-fields").replaceChildren(...campos(estilo, camposEstilo, "estilo", tipografia));
        porId("editor-paragrafo").querySelector(".editor-fields").replaceChildren(...campos(estilo, camposEstilo, "estilo", paragrafos));
        porId("editor-pagina").querySelector(".editor-fields").replaceChildren(
            ...campos(pagina, camposPagina, "pagina"),
            grupo("Margens", campos(pagina.margens, camposMargens, "margens")),
            grupo("Cabeçalho", campos(pagina.cabecalho, camposFaixa, "cabecalho")),
            grupo("Rodapé", campos(pagina.rodape, camposFaixa, "rodape")),
            grupo("Numeração", campos(pagina.numeracao, camposNumeracao, "numeracao")),
        );
        porId("editor-preliminares").querySelector(".editor-fields").replaceChildren(
            campo(rascunho, "capa", ["Incluir capa", "booleano"], "perfil"),
            campo(rascunho, "folhaRosto", ["Incluir folha de rosto", "booleano"], "perfil"),
        );
        atualizar();
    }

    function atualizar() {
        const { pagina, capa, folhaRosto, estilos } = rascunho;
        const estilo = estilos[seletor.value];
        const descricao = (id, valor) => { porId(id).querySelector(".editor-values").textContent = valor; };
        descricao("editor-texto", estilo.fonte + " · " + estilo.tamanho + " pt");
        descricao("editor-paragrafo", nomes[estilo.alinhamento] + " · Entrelinhas " + estilo.entrelinhas.toLocaleString("pt-BR"));
        descricao("editor-pagina", nomes[pagina.formato] + " · " + nomes[pagina.orientacao] +
            (pagina.numeracao.ativa ? " · Numeração ativa" : ""));
        descricao("editor-preliminares", "Capa " + (capa ? "ativada" : "desativada") +
            " · Folha de rosto " + (folhaRosto ? "ativada" : "desativada"));
        porId("pagina-largura").disabled = porId("pagina-altura").disabled = pagina.formato !== "personalizado";
        for (const faixa of ["cabecalho", "rodape"]) {
            porId(faixa + "-alinhamento").disabled = !pagina[faixa].ativo;
            porId(faixa + "-distancia").disabled = !pagina[faixa].ativo &&
                !(pagina.numeracao.ativa && pagina.numeracao.posicao === faixa);
        }
        for (const chave of ["posicao", "alinhamento", "inicio", "primeiraPagina"]) {
            porId("numeracao-" + chave).disabled = !pagina.numeracao.ativa;
        }
        const alinhamento = { esquerda: "left", centro: "center", direita: "right", justificado: "justify" };
        Object.assign(textoAmostra.style, {
            fontFamily: '"' + estilo.fonte + '", serif',
            fontSize: estilo.tamanho + "pt",
            lineHeight: String(estilo.entrelinhas),
            fontWeight: estilo.negrito ? "bold" : "normal",
            fontStyle: estilo.italico ? "italic" : "normal",
            textDecoration: [estilo.sublinhado && "underline", estilo.tachado && "line-through"].filter(Boolean).join(" ") || "none",
            color: "#" + estilo.cor,
            textTransform: estilo.capitalizacao === "maiusculas" ? "uppercase" : "none",
            fontVariantCaps: estilo.capitalizacao === "versalete" ? "small-caps" : "normal",
            textAlign: alinhamento[estilo.alinhamento],
        });
    }

    function alterado() {
        return Boolean(rascunho && JSON.stringify(rascunho) !== referencia);
    }

    function abrir(configuracao, perfil, callbacks) {
        editados = new Set(callbacks.explicitFields);
        rascunho = structuredClone(configuracao);
        referencia = JSON.stringify(rascunho);
        opcoes = callbacks;
        seletor.value = "corpo";
        porId("save-edit").textContent = perfil.original ? "Salvar como novo perfil" : "Salvar alterações";
        renderizar();
        editor.hidden = false;
        porId("edit-profile").setAttribute("aria-expanded", "true");
        porId("editor-title").focus();
    }

    function fechar(focar = true) {
        rascunho = undefined;
        editor.hidden = true;
        porId("edit-profile").setAttribute("aria-expanded", "false");
        if (focar) porId("edit-profile").focus();
    }

    function confirmarDescarte() {
        return !alterado() || confirm("Descartar as alterações de formatação que ainda não foram aplicadas?");
    }

    function restaurar(secao) {
        const base = PREDEFINICOES[rascunho.base].configuracao;
        if (secao === "pagina") {
            rascunho.pagina = structuredClone(base.pagina);
            for (const chave of editados) {
                if (!Object.hasOwn(categorias, chave.split(".")[0])) editados.delete(chave);
            }
        }
        else if (secao === "preliminares") {
            rascunho.capa = base.capa;
            rascunho.folhaRosto = base.folhaRosto;
        } else {
            const chaves = secao === "texto" ? tipografia : paragrafos;
            for (const chave of chaves) {
                rascunho.estilos[seletor.value][chave] = base.estilos[seletor.value][chave];
                editados.delete(seletor.value + "." + chave);
            }
        }
        renderizar();
        opcoes.informar("Seção restaurada aos valores do perfil base.");
    }

    function aplicar(acao) {
        try {
            opcoes[acao](resolverConfiguracao(rascunho), editados);
        } catch (erro) {
            opcoes.falhar(erro.message);
        }
    }

    seletor.addEventListener("change", renderizar);
    porId("cancel-edit").addEventListener("click", () => { if (confirmarDescarte()) fechar(); });
    porId("apply-edit").addEventListener("click", () => aplicar("aplicar"));
    porId("save-edit").addEventListener("click", () => aplicar("salvar"));
    for (const secao of ["texto", "paragrafo", "pagina", "preliminares"]) {
        porId("editor-" + secao).querySelector("button").addEventListener("click", () => restaurar(secao));
    }

    globalThis.FormareEditor = { abrir, fechar, alterado, confirmarDescarte };
})();
