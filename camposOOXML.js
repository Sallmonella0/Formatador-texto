const { W } = require("./xml");
const { filho, valor, normalizar, nomeEstilo, cadeiaDeEstilos, tipoControle } = require("./estruturaOOXML");

// TOC também representa listas de figuras e tabelas, conforme os modificadores.
const GERADO = /^\s*(?:TOC|INDEX|TOA|BIBLIOGRAPHY)(?=\s|\\|$)/iu;
const ESTILO_GERADO = /^(?:(?:toc|sumario|tableofcontents|indice)[1-9]?|tocheading|titulodosumario|titulodoindice|(?:tableof|lista(?:de|d[ao]s)|indice(?:de|d[ao]s))(?:figures|tables|figuras|tabelas|ilustracoes)[1-9]?)$/u;
const REFERENCIA_PAGINA = /^\s*PAGEREF\s/iu;
const GALERIA_GERADA = /^(?:tableofcontents|tableoffigures|tableoftables|sumario|indice|listadefiguras|listadetabelas)$/u;

function estiloGerado(p, estilos) {
    const id = valor(filho(filho(p, "pPr"), "pStyle"));
    return [id, ...cadeiaDeEstilos(id, estilos).flatMap(e => [valor(e, "styleId"), nomeEstilo(e)])].some(nome => ESTILO_GERADO.test(normalizar(nome)));
}

function analisarCampos(corpo, estilos) {
    const bloqueados = new Set();
    const gerados = new Set();
    const runsDeCampo = new Set();
    let incompleto = false;

    function historia(raiz) {
        const paragrafos = [];
        const eventos = [];
        const runs = [];
        const pilha = [];
        const paginados = new Set();
        const simples = [];

        // Cada caixa de texto tem sua própria sequência, mesmo dentro da mesma parte.
        function visitar(no, atual, controle, run) {
            if (no.namespaceURI === W) {
                if (no.localName === "txbxContent" && no !== raiz) {
                    historia(no);
                    return;
                }
                if (["pPr", "rPr", "sectPr", "sdtPr", "sdtEndPr"].includes(no.localName)) return;
                if (no.localName === "sdt") controle ||= GALERIA_GERADA.test(tipoControle(no));
                if (no.localName === "p") {
                    atual = paragrafos.length;
                    paragrafos.push(no);
                    if (controle || estiloGerado(no, estilos)) gerados.add(no);
                }
                if (no.localName === "r") {
                    run = runs.length;
                    runs.push(no);
                }
                if (no.localName === "fldSimple") {
                    if (run !== undefined) runsDeCampo.add(runs[run]);
                    simples.push({ inicio: atual, primeiroDescendente: paragrafos.length,
                        gerado: GERADO.test(valor(no, "instr")) });
                }
                if (atual !== undefined && ["fldChar", "instrText"].includes(no.localName)) {
                    eventos.push({ no, atual, run });
                }
            }
            for (const filho of Array.from(no.childNodes)) {
                if (filho.nodeType === 1) visitar(filho, atual, controle, run);
            }
            if (no.namespaceURI === W && no.localName === "fldSimple") {
                const { inicio, primeiroDescendente, gerado } = simples.pop();
                if (!gerado) return;
                if (inicio !== undefined) gerados.add(paragrafos[inicio]);
                for (let i = primeiroDescendente; i < paragrafos.length; i++) gerados.add(paragrafos[i]);
            }
        }
        visitar(raiz);

        const intervalos = new Int32Array(paragrafos.length + 1);
        const resultados = new Int32Array(paragrafos.length + 1);
        const trechos = new Int32Array(runs.length + 1);
        function proteger(inicio, fim, gerado) {
            const contagem = gerado ? resultados : intervalos;
            contagem[inicio]++;
            contagem[fim + 1]--;
        }

        function sinalizar(atual) {
            incompleto = true;
            bloqueados.add(paragrafos[atual]);
        }

        for (const { no, atual, run } of eventos) {
            const tipo = valor(no, "fldCharType");
            const campo = pilha.at(-1);
            if (run !== undefined) runsDeCampo.add(runs[run]);
            if (tipo === "begin") {
                pilha.push({ inicio: atual, run, instrucao: [], ultimoCodigo: atual, separado: false });
            } else if (!campo) sinalizar(atual);
            else if (tipo === "end") {
                pilha.pop();
                const instrucao = campo.instrucao.join("");
                if (GERADO.test(instrucao)) proteger(campo.inicio, atual, true);
                else {
                    if (campo.inicio === atual && REFERENCIA_PAGINA.test(instrucao)) paginados.add(atual);
                    if (campo.run !== undefined && run !== undefined) {
                        trechos[campo.run]++;
                        trechos[run + 1]--;
                    }
                }
            } else if (tipo === "separate" && !campo.separado) {
                campo.separado = true;
                campo.ultimoCodigo = atual;
            } else if (no.localName === "instrText" && !campo.separado) {
                campo.instrucao.push(no.textContent);
                campo.ultimoCodigo = atual;
            } else sinalizar(atual);
        }
        let trechosAtivos = 0;
        for (const [i, run] of runs.entries()) {
            trechosAtivos += trechos[i];
            if (trechosAtivos) runsDeCampo.add(run);
        }
        if (pilha.length) {
            incompleto = true;
            // Só prolongar um campo truncado enquanto as linhas contíguas tiverem
            // estilo de resultado ou referência de página com tabulação.
            const fim = new Int32Array(paragrafos.length + 1);
            fim[paragrafos.length] = paragrafos.length - 1;
            for (let i = paragrafos.length - 1; i >= 0; i--) {
                const p = paragrafos[i];
                const entrada = gerados.has(p) || (paginados.has(i) && p.getElementsByTagNameNS(W, "tab").length);
                fim[i] = entrada ? fim[i + 1] : i - 1;
            }
            for (const campo of pilha) {
                const gerado = GERADO.test(campo.instrucao.join(""));
                const ultimo = gerado && campo.separado ? fim[campo.ultimoCodigo + 1] : campo.ultimoCodigo;
                proteger(campo.inicio, ultimo, gerado);
            }
        }
        let ativos = 0;
        let resultadosAtivos = 0;
        for (const [i, p] of paragrafos.entries()) {
            ativos += intervalos[i];
            resultadosAtivos += resultados[i];
            if (ativos) bloqueados.add(p);
            if (resultadosAtivos) gerados.add(p);
        }
    }

    historia(corpo);
    for (const p of gerados) bloqueados.add(p);
    return { bloqueados, gerados, runsDeCampo, incompleto };
}

module.exports = { analisarCampos };
