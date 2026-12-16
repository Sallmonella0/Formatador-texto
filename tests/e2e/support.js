const { once } = require("node:events");
const { readFile } = require("node:fs/promises");
const { expect } = require("@playwright/test");
const { DOMParser } = require("@xmldom/xmldom");
const JSZip = require("jszip");
const { elementos } = require("../fixtures/xml");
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

const continuar = page => page.getByRole("button", { name: /^(Escolher perfil|Configurar documento|Revisar DOCX)$/ });
const baixar = page => page.getByRole("button", { name: "Baixar DOCX", exact: true });
const seletorArquivo = page => page.getByLabel("Selecionar arquivo", { exact: true });
const perfil = (page, name) => page.getByRole("radio", { name, exact: true });

async function preencherCapa(page) {
    await page.getByLabel("Título", { exact: true }).fill(capaFicticia.title);
    await page.getByLabel("Autor", { exact: true }).fill(capaFicticia.author);
    await page.getByLabel("Instituição", { exact: true }).fill(capaFicticia.institution);
}

const personalizar = page => page.getByRole("button", { name: "Personalizar perfil", exact: true });

async function duplicarPerfil(page, nome) {
    await page.getByRole("button", { name: "Duplicar perfil", exact: true }).click();
    const dialogo = page.getByRole("dialog");
    await dialogo.getByLabel("Nome do perfil", { exact: true }).fill(nome);
    await dialogo.getByRole("button", { name: "Duplicar", exact: true }).click();
    await expect(perfil(page, nome)).toBeChecked();
}

async function abrirSecao(page, seletor) {
    const secao = page.locator(seletor);
    if (await secao.getAttribute("open") === null) await secao.locator("summary").click();
}

async function ajustarRelatorio(page) {
    await personalizar(page).click();
    await expect(page.locator("#style-category")).toHaveValue("corpo");
    await page.locator("#estilo-fonte").selectOption("Georgia");
    await page.locator("#estilo-tamanho").fill("11");
    await abrirSecao(page, "#editor-paragrafo");
    await page.locator("#estilo-entrelinhas").fill("1.5");
    await page.locator("#estilo-primeiraLinha").fill("1.25");
    await abrirSecao(page, "#editor-pagina");
    await page.locator("#margens-esquerda").fill("3.5");
    await abrirSecao(page, "#editor-preliminares");
    await page.locator("#perfil-capa").uncheck();
    await page.locator("#perfil-folhaRosto").uncheck();
}

async function lerDownload(download) {
    const pacote = await JSZip.loadAsync(await readFile(await download.path()), { checkCRC32: true });
    async function parte(nome) {
        return new DOMParser().parseFromString(await pacote.file("word/" + nome).async("string"), "application/xml");
    }
    const documento = await parte("document.xml");
    const estilos = await parte("styles.xml");
    const paragrafos = elementos(documento, "w:p");
    const fimPreliminares = paragrafos.findLastIndex(p => elementos(p, "w:sectPr").length);
    const estilo = id => elementos(estilos, "w:style").find(s => s.getAttribute("w:styleId") === id);
    return {
        preliminares: paragrafos.slice(0, fimPreliminares + 1).map(p => p.textContent).filter(Boolean),
        corpo: paragrafos.slice(fimPreliminares + 1),
        secoes: elementos(documento, "w:sectPr"),
        estilo,
    };
}

module.exports = {
    chromiumOptions, iniciarAplicacao, arquivoFicticio, continuar, baixar, seletorArquivo, perfil,
    preencherCapa, capaFicticia, paragrafosFicticios,
    personalizar, duplicarPerfil, abrirSecao, ajustarRelatorio, lerDownload,
};
