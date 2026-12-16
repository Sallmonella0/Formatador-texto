const { once } = require("node:events");
const { criarApp } = require("../../server");
const { documento } = require("../fixtures/documentos");

const chromiumOptions = { executablePath: process.env.FORMARE_CHROMIUM_PATH };
const mimeDocx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const paragrafosFicticios = [
    "1. Introdução",
    "A biblioteca fictícia Aurora catalogou amostras de um jardim imaginário.",
    "Os dados servem como exemplo de um documento formatado pelo FORMARE.",
];
const capaFicticia = {
    title: "Inventário do jardim Aurora",
    author: "Equipe fictícia Aurora",
    institution: "Instituto fictício do Horizonte",
};

async function iniciarAplicacao() {
    const servidor = criarApp().listen(0, "127.0.0.1");
    await once(servidor, "listening");
    return {
        url: "http://127.0.0.1:" + servidor.address().port,
        fechar: () => servidor[Symbol.asyncDispose](),
    };
}

async function arquivoFicticio(name = "inventario-jardim-aurora.docx") {
    return { name, mimeType: mimeDocx, buffer: await documento(paragrafosFicticios) };
}

const continuar = page => page.getByRole("button", { name: /^(Escolher perfil|Configurar capa|Revisar DOCX)$/ });
const baixar = page => page.getByRole("button", { name: "Baixar DOCX", exact: true });
const seletorArquivo = page => page.getByLabel("Selecionar arquivo", { exact: true });
const perfil = (page, name) => page.getByRole("radio", { name, exact: true });

async function preencherCapa(page) {
    await page.getByLabel("Título", { exact: true }).fill(capaFicticia.title);
    await page.getByLabel("Autor", { exact: true }).fill(capaFicticia.author);
    await page.getByLabel("Instituição", { exact: true }).fill(capaFicticia.institution);
}

module.exports = {
    chromiumOptions, iniciarAplicacao, arquivoFicticio, continuar, baixar, seletorArquivo, perfil,
    preencherCapa, capaFicticia, paragrafosFicticios,
};
