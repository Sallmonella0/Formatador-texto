"use strict";

(function (global) {
    const api = typeof module === "object" && module.exports
        ? require("./configuracao")
        : global.FormareConfig;
    const { PREDEFINICOES, resolverConfiguracao } = api;

    const VERSAO = 1;
    const ESQUEMA = "formare-perfil";
    const CHAVE_PERFIS = "formare.perfis.v1";
    const CHAVE_ANTERIOR = "formare";
    const LIMITE_BYTES_PERFIL = 64 * 1024;
    const LIMITE_NOME_PERFIL = 80;
    const avisoArmazenamento = "O armazenamento local está indisponível. Os perfis estão disponíveis nesta sessão.";
    const avisoInvalidos = "Os perfis salvos estavam inválidos. As predefinições foram carregadas.";
    const compararNomes = new Intl.Collator("pt-BR", { sensitivity: "base" }).compare;
    const codificador = new TextEncoder();

    const predefinido = id => typeof id === "string" && Object.hasOwn(PREDEFINICOES, id);
    const configuracaoBase = base => resolverConfiguracao({ versao: VERSAO, base });
    const objeto = valor => valor !== null && typeof valor === "object" && !Array.isArray(valor);
    const originais = Object.entries(PREDEFINICOES).map(([id, perfil]) => ({
        id, nome: perfil.nome, descricao: perfil.descricao, configuracao: configuracaoBase(id),
    }));

    function normalizarNome(valor) {
        if (typeof valor !== "string") throw new Error("Informe um nome para o perfil.");
        const nome = valor.trim().normalize("NFC");
        if (!nome || nome.length > LIMITE_NOME_PERFIL || /[\p{Cc}\p{Cs}]/u.test(nome)) {
            throw new Error(`Use de 1 a ${LIMITE_NOME_PERFIL} caracteres válidos no nome do perfil.`);
        }
        return nome;
    }

    function verificarNome(valor, perfis, id) {
        const nome = normalizarNome(valor);
        if (nomeEmUso(nome, perfis, id)) {
            throw new Error("Já existe um perfil com esse nome.");
        }
        return nome;
    }

    function nomeEmUso(nome, perfis, id) {
        return [...originais, ...perfis].some(perfil => perfil.id !== id && compararNomes(nome, perfil.nome) === 0);
    }

    function nomeParaImportar(valor, perfis) {
        const nome = normalizarNome(valor);
        let candidato = nome;
        for (let ordem = 1; nomeEmUso(candidato, perfis); ordem++) {
            const sufixo = ordem === 1 ? " (importado)" : ` (importado ${ordem})`;
            const prefixo = nome.slice(0, LIMITE_NOME_PERFIL - sufixo.length).replace(/\p{Cs}$/u, "").trimEnd();
            candidato = prefixo + sufixo;
        }
        return candidato;
    }

    function migrarFavoritos(storage) {
        try {
            const anterior = JSON.parse(storage.getItem(CHAVE_ANTERIOR));
            return Array.isArray(anterior?.favorites) ? [...new Set(anterior.favorites.filter(predefinido))] : [];
        } catch {
            return [];
        }
    }

    function lerEstado(texto) {
        const salvo = JSON.parse(texto);
        if (!objeto(salvo) || salvo.versao !== VERSAO ||
            !Array.isArray(salvo.personalizados) || !Array.isArray(salvo.favoritos)) {
            throw new Error(avisoInvalidos);
        }

        const personalizados = [];
        const ids = new Set(originais.map(perfil => perfil.id));
        for (const perfil of salvo.personalizados) {
            if (!objeto(perfil) || typeof perfil.id !== "string" ||
                !/^local-[\da-f-]{36}$/u.test(perfil.id) || ids.has(perfil.id)) {
                throw new Error(avisoInvalidos);
            }
            personalizados.push({
                id: perfil.id,
                nome: verificarNome(perfil.nome, personalizados),
                configuracao: resolverConfiguracao(perfil.configuracao),
            });
            ids.add(perfil.id);
        }

        let ultima = null;
        if (salvo.ultima !== null) {
            if (!objeto(salvo.ultima)) throw new Error(avisoInvalidos);
            const configuracao = resolverConfiguracao(salvo.ultima.configuracao);
            ultima = {
                id: ids.has(salvo.ultima.id) ? salvo.ultima.id : configuracao.base,
                configuracao,
            };
        }
        return {
            versao: VERSAO, personalizados, ultima,
            favoritos: [...new Set(salvo.favoritos.filter(id => ids.has(id)))],
            padrao: ids.has(salvo.padrao) ? salvo.padrao : "abnt",
        };
    }

    function verificarTamanho(texto) {
        if (typeof texto !== "string") throw new Error("O perfil precisa ser um arquivo JSON.");
        if (texto.length > LIMITE_BYTES_PERFIL || codificador.encode(texto).length > LIMITE_BYTES_PERFIL) {
            throw new Error("O perfil JSON excede o limite de 64 KiB.");
        }
    }

    function lerPerfil(texto) {
        verificarTamanho(texto);
        let perfil;
        try {
            perfil = JSON.parse(texto.replace(/^\uFEFF/u, ""));
        } catch {
            throw new Error("O arquivo não contém um JSON válido.");
        }
        if (!objeto(perfil) || perfil.esquema !== ESQUEMA || perfil.versao !== VERSAO ||
            Object.keys(perfil).length !== 4 || !Object.hasOwn(perfil, "nome") ||
            !Object.hasOwn(perfil, "configuracao")) {
            throw new Error("O esquema ou a versão do perfil é incompatível.");
        }
        return perfil;
    }

    function criarRepositorio(storage) {
        let estado = { versao: VERSAO, personalizados: [], favoritos: [], padrao: "abnt", ultima: null };
        let aviso = "";
        try {
            storage ??= global.localStorage;
            const texto = storage.getItem(CHAVE_PERFIS);
            estado.favoritos = migrarFavoritos(storage);
            if (texto !== null) {
                try {
                    estado = lerEstado(texto);
                } catch {
                    aviso = avisoInvalidos;
                }
            }
        } catch {
            aviso = avisoArmazenamento;
        }

        function atualizar(campos) {
            estado = { ...estado, ...campos };
            try {
                storage.setItem(CHAVE_PERFIS, JSON.stringify(estado));
                aviso = "";
            } catch {
                aviso = avisoArmazenamento;
            }
        }

        function detalhes(perfil) {
            return {
                ...structuredClone(perfil),
                descricao: perfil.descricao ?? "Perfil local",
                original: predefinido(perfil.id),
                favorito: estado.favoritos.includes(perfil.id),
            };
        }

        function buscar(id) {
            const perfil = [...originais, ...estado.personalizados].find(perfil => perfil.id === id);
            if (!perfil) throw new Error("O perfil selecionado não está disponível.");
            return perfil;
        }

        function editar(id, campos) {
            buscar(id);
            if (predefinido(id)) throw new Error("Duplique a predefinição para editar uma cópia.");
            atualizar({
                personalizados: estado.personalizados.map(perfil => perfil.id === id ? { ...perfil, ...campos } : perfil),
            });
            return detalhes(buscar(id));
        }

        function criar(nome, configuracao) {
            const perfil = {
                id: "local-" + global.crypto.randomUUID(),
                nome: verificarNome(nome, estado.personalizados),
                configuracao: resolverConfiguracao(configuracao),
            };
            atualizar({ personalizados: [...estado.personalizados, perfil] });
            return detalhes(perfil);
        }

        return {
            get perfis() {
                return [...originais, ...estado.personalizados].map(detalhes);
            },
            get padrao() {
                return estado.padrao;
            },
            get ultima() {
                return structuredClone(estado.ultima);
            },
            get aviso() {
                return aviso;
            },
            obter(id) {
                return detalhes(buscar(id));
            },
            criar,
            duplicar(id, nome) {
                return criar(nome, buscar(id).configuracao);
            },
            salvar(id, configuracao) {
                return editar(id, { configuracao: resolverConfiguracao(configuracao) });
            },
            renomear(id, nome) {
                return editar(id, { nome: verificarNome(nome, estado.personalizados, id) });
            },
            excluir(id) {
                buscar(id);
                if (predefinido(id)) throw new Error("As predefinições são protegidas.");
                const ultima = estado.ultima?.id === id
                    ? { ...estado.ultima, id: estado.ultima.configuracao.base }
                    : estado.ultima;
                atualizar({
                    personalizados: estado.personalizados.filter(perfil => perfil.id !== id),
                    favoritos: estado.favoritos.filter(favorito => favorito !== id),
                    padrao: estado.padrao === id ? "abnt" : estado.padrao,
                    ultima,
                });
            },
            restaurar(id) {
                return editar(id, { configuracao: configuracaoBase(buscar(id).configuracao.base) });
            },
            favoritar(id) {
                buscar(id);
                const favoritos = new Set(estado.favoritos);
                const favorito = !favoritos.delete(id);
                if (favorito) favoritos.add(id);
                atualizar({ favoritos: [...favoritos] });
                return favorito;
            },
            definirPadrao(id) {
                buscar(id);
                atualizar({ padrao: id });
            },
            registrarUltima(id, configuracao) {
                buscar(id);
                atualizar({ ultima: { id, configuracao: resolverConfiguracao(configuracao) } });
            },
            importar(texto) {
                const { nome, configuracao } = lerPerfil(texto);
                return criar(nomeParaImportar(nome, estado.personalizados), configuracao);
            },
            exportar(id, configuracao) {
                const perfil = buscar(id);
                const texto = JSON.stringify({
                    esquema: ESQUEMA, versao: VERSAO, nome: perfil.nome,
                    configuracao: resolverConfiguracao(configuracao ?? perfil.configuracao),
                }, null, 2);
                verificarTamanho(texto);
                return texto;
            },
        };
    }

    const perfis = { criarRepositorio, LIMITE_BYTES_PERFIL, LIMITE_NOME_PERFIL };
    if (typeof module === "object" && module.exports) module.exports = perfis;
    else global.FormarePerfis = perfis;
})(globalThis);
