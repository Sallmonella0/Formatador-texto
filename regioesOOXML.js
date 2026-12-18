const { W } = require("./xml");
const { classificarEstilo } = require("./analisarDocx");
const { filhos, filho, valor, ativo, normalizar, cadeiaDeEstilos, nomeEstilo, conteudo,
    fimDeSecao, secoesFisicas, tipoControle } = require("./estruturaOOXML");

const CAPA = /^(?:capa|(?:tituloda|autor(?:da)?)capa|coverpage(?:title|author|subtitle)?|cover)$/u;
const FOLHA = /^(?:folha(?:de)?rosto|titulodafolhaderosto|titlepage(?:title|author|subtitle)?)$/u;
const PRE_TEXTUAL = /^(?:resumo|abstract|resumen|agradecimentos|dedicatoria|epigrafe|sumario|tableofcontents|(?:lista|indice)(?:de|d[ao]s)(?:figuras|tabelas|ilustracoes|quadros|abreviaturas(?:esiglas)?|siglas|simbolos))$/u;
const METADADO = /\b(?:universidade|instituto|institui[cç][aã]o|faculdade|curso|orienta[cç][aã]o|[ao]utor(?:es|ia)?|trabalho de conclus[aã]o|monografia|disserta[cç][aã]o|tese|\d{4})\b/iu;
const NATUREZA = /\b(?:orienta(?:dor|dora|[cç][aã]o)|requisito|obten[cç][aã]o|apresentad[oa] (?:a|à|ao)|natureza do trabalho)\b/iu;
const QUEBRA_SECAO = /^(?:nextPage|oddPage|evenPage)?$/u;
const MARCAS_INICIAIS = { _FormareCapa: "capa", _FormareFolhaRosto: "folhaRosto" };

function nos(no, nome) {
    return Array.from(no.getElementsByTagNameNS(W, nome));
}

function folhaExplicita(bloco, nomes) {
    const sinais = [...nomes.map(normalizar), tipoControle(bloco)];
    for (const marca of nos(bloco, "bookmarkStart")) {
        const nome = valor(marca, "name");
        if (Object.hasOwn(MARCAS_INICIAIS, nome)) return MARCAS_INICIAIS[nome];
    }
    if (sinais.some(nome => FOLHA.test(nome))) return "folhaRosto";
    if (sinais.some(nome => CAPA.test(nome))) return "capa";
}

function infoBloco(bloco, estilos, gerados) {
    const pPr = filho(bloco, "pPr");
    const id = valor(filho(pPr, "pStyle"));
    const cadeia = cadeiaDeEstilos(id, estilos);
    const nomes = [id, ...cadeia.map(nomeEstilo)];
    const prop = nome => filho(pPr, nome) || cadeia.map(e => filho(filho(e, "pPr"), nome)).find(Boolean);
    const estilosR = cadeia.map(e => filho(e, "rPr"));
    const diretosR = filhos(bloco).filter(n => n.localName === "r").map(r => filho(r, "rPr"));
    const texto = (bloco.localName === "p" ? conteudo(bloco) : nos(bloco, "t").map(n => n.textContent).join("")).trim();
    const imagem = nos(bloco, "drawing").length > 0 || nos(bloco, "pict").length > 0;
    const grande = [...diretosR, ...estilosR].some(rPr => Number(valor(filho(rPr, "sz"))) >= 40);
    const central = valor(prop("jc")) === "center";
    const espacado = ["before", "after"].some(nome => Number(valor(prop("spacing"), nome)) >= 400);
    const explicita = folhaExplicita(bloco, nomes);
    const sub = gerados.has(bloco) || (bloco.localName !== "p" && nos(bloco, "p").some(p => gerados.has(p)));
    const rotulo = normalizar(texto);
    const pre = PRE_TEXTUAL.test(rotulo);
    const categoria = classificarEstilo(id, nomes[1]);
    const nivel = valor(prop("outlineLvl"));
    const titulo = categoria === "TITULO_DOCUMENTO";
    const cabecalho = ["TITULO_SECCAO", "SUBTITULO", "TITULO_NIVEL_3", "TITULO_NIVEL_4", "TITULO_NIVEL_5"].includes(categoria) ||
        /^[0-8]$/u.test(nivel) || (texto.length <= 120 && /^\d{1,2}(?:\.\d+)*\.?\s+\p{L}/u.test(texto)) ||
        rotulo === "introducao";
    const secao = fimDeSecao(bloco);
    return {
        bloco, texto, imagem, grande, central, espacado, titulo, explicita, pre, gerado: sub,
        corpo: !pre && !sub && !explicita && cabecalho,
        atividadeCorpo: bloco.localName === "tbl" || categoria === "LEGENDA" || Boolean(prop("numPr")),
        quebraAntes: ativo(prop("pageBreakBefore")) && !sub,
        quebraDepois: nos(bloco, "br").some(n => valor(n, "type") === "page") ||
            Boolean(secao && QUEBRA_SECAO.test(valor(filho(secao, "type")) || "")),
        prosa: texto.length > 90 || (!central && /[.!?]$/u.test(texto) && texto.split(/\s+/u).length >= 9),
    };
}

function diagnosticarFolha(grupo, capaAnterior, delimitada) {
    const explicita = grupo.find(b => b.explicita)?.explicita;
    if (explicita) return { tipo: explicita, ambigua: false };
    const linhas = grupo.filter(b => b.texto);
    const destaque = linhas.some(b => b.titulo || b.grande);
    const institucionais = linhas.filter(b => METADADO.test(b.texto)).length;
    const alinhadas = linhas.filter(b => b.central || b.espacado).length;
    const natureza = linhas.some(b => NATUREZA.test(b.texto));
    if (capaAnterior && natureza && destaque && (delimitada || alinhadas)) return { tipo: "folhaRosto", ambigua: true };
    if (capaAnterior || linhas.length < 2) return;
    if (destaque && (institucionais >= 2 || (alinhadas >= 2 && (delimitada || institucionais)) ||
        (delimitada && (institucionais || grupo.some(b => b.imagem))))) {
        return { tipo: "capa", ambigua: true };
    }
}

function regioesIniciais(blocos, estilos, gerados) {
    const regioes = [];
    let grupo = [];
    let capaAnterior = false;
    let delimitadaAntes = false;
    let explicita;
    let preTextual = false;
    let capaProvavel = false;

    function acrescentar(tipo, ambigua, itens) {
        regioes.push({ tipo, ambigua, blocos: itens.map(b => b.bloco) });
        if (tipo === "capa") capaAnterior = true;
    }

    function fechar(delimitadaDepois) {
        if (!grupo.length) return;
        const delimitada = delimitadaAntes || delimitadaDepois;
        const inicioPre = grupo.findIndex(b => b.pre || b.gerado);
        const prefixo = inicioPre < 0 ? grupo : grupo.slice(0, inicioPre);
        const prosa = prefixo.findIndex(b => b.prosa && !b.explicita);
        const possivelFolha = delimitada || prosa < 0 ? prefixo : prefixo.slice(0, prosa);
        const folha = diagnosticarFolha(possivelFolha, capaAnterior, delimitada);
        if (folha) acrescentar(folha.tipo, folha.ambigua, possivelFolha);
        if (inicioPre >= 0) acrescentar("preTextual", !grupo.some(b => b.gerado), folha ? grupo.slice(inicioPre) : grupo);
        grupo = [];
        preTextual = false;
        capaProvavel = false;
        explicita = undefined;
    }

    for (const bloco of blocos) {
        const item = infoBloco(bloco, estilos, gerados);
        if (item.corpo || (item.atividadeCorpo && !explicita && !preTextual)) {
            fechar(false);
            break;
        }
        const trocaFolha = item.explicita && (explicita ? item.explicita !== explicita :
            item.explicita === "folhaRosto" && diagnosticarFolha(grupo, capaAnterior, delimitadaAntes));
        if (item.quebraAntes || trocaFolha) {
            fechar(item.quebraAntes);
            delimitadaAntes = item.quebraAntes;
        }
        grupo.push(item);
        explicita ||= item.explicita;
        preTextual ||= item.pre || item.gerado;
        if (item.quebraDepois) {
            fechar(true);
            delimitadaAntes = true;
        } else if (grupo.length > 1 && item.prosa && !capaAnterior && regioes.length === 0 &&
            !preTextual && !explicita && !capaProvavel) {
            capaProvavel = Boolean(diagnosticarFolha(grupo.slice(0, -1), false, delimitadaAntes));
            if (!capaProvavel) {
                // Um título com a prosa do próprio documento não define uma capa.
                fechar(false);
                break;
            }
        }
    }
    fechar(false);
    return regioes;
}

function folhasGeradas(blocos) {
    for (const [i, bloco] of blocos.entries()) {
        const marca = nos(bloco, "bookmarkStart").find(n => valor(n, "name") === "_FormareInicio");
        if (!marca) continue;
        const fim = blocos.findIndex((atual, j) => j >= i && nos(atual, "bookmarkEnd")
            .some(n => valor(n, "id") === valor(marca, "id")));
        if (fim >= i) return blocos.slice(i, fim + 1);
    }
    return [];
}

function analisarRegioes(corpo, estilos, gerados) {
    const secoes = secoesFisicas(corpo).map((secao, i) => ({
        ...secao, id: "secao-" + i, numero: i + 1,
        orientacao: valor(filho(secao.propriedades, "pgSz"), "orient") === "landscape" ? "landscape" : "portrait",
    }));
    const blocos = secoes.flatMap(s => s.blocos);
    const fixos = folhasGeradas(blocos);
    const originais = new Set(fixos);
    const regioes = regioesIniciais(blocos.filter(b => !originais.has(b)), estilos, gerados);
    const secaoPorBloco = new Map();
    for (const s of secoes) for (const b of s.blocos) secaoPorBloco.set(b, s);
    for (const [i, regiao] of regioes.entries()) {
        regiao.id = "regiao-" + i;
        const locais = new Map();
        for (const b of regiao.blocos) {
            const secao = secaoPorBloco.get(b);
            locais.set(secao, (locais.get(secao) || 0) + 1);
        }
        regiao.geometriaCompartilhada = [...locais].some(([secao, quantidade]) => secao.blocos.length > quantidade);
    }
    return { secoes, regioes, fixos };
}

function selecionarProtecao(mapa, escolha = {}) {
    const blocos = new Set(mapa.fixos);
    for (const regiao of mapa.regioes) {
        if (escolha.regioes?.[regiao.id] !== "formatar") {
            for (const b of regiao.blocos) blocos.add(b);
        }
    }
    const secoes = new Set(escolha.secoes);
    for (const s of mapa.secoes) {
        if (s.blocos.length && s.blocos.every(b => blocos.has(b))) secoes.add(s.id);
        if (secoes.has(s.id)) for (const b of s.blocos) blocos.add(b);
    }
    return { blocos, secoes };
}

module.exports = { analisarRegioes, selecionarProtecao };
