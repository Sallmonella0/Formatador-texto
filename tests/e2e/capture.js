/* global document */

const path = require("node:path");
const { mkdir } = require("node:fs/promises");
const { documento } = require("../fixtures/documentos");
const { chromium, devices, expect } = require("@playwright/test");
const {
    chromiumOptions, iniciarAplicacao, arquivoFicticio, continuar, baixar,
    seletorArquivo, preencherCapa, duplicarPerfil, ajustarRelatorio, personalizar,
} = require("./support");

const destino = path.resolve(process.env.FORMARE_CAPTURAS_DIR ?? path.join(__dirname, "../../docs/capturas"));
const fluxoCompleto = process.argv.includes("--fluxo");

async function capturar(page, nome, fullPage = true) {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({ path: path.join(destino, nome + ".png"), fullPage, animations: "disabled" });
}

async function capturarPreservacao(page, arquivo, nome) {
    const buffer = await documento([
        "INVENTÁRIO DO JARDIM AURORA · 01",
        "Primeira coleta de amostras.",
        "OBSERVAÇÕES DE CAMPO",
        "A temperatura do solo foi registrada no início da manhã.",
    ]);
    await seletorArquivo(page).setInputFiles({ ...arquivo, buffer });
    await continuar(page).click();
    await continuar(page).click();
    await preencherCapa(page);
    await expect(page.locator("#modes :checked")).toHaveValue("conservador");
    await ajustarRelatorio(page);
    await page.locator("#perfil-capa").check();
    await page.locator("#apply-edit").click();
    await capturar(page, "modos-" + nome);
    await continuar(page).click();
    await expect(baixar(page)).toBeEnabled();
    await expect(page.locator("#body-info")).toContainText("Georgia");
    const seletores = page.locator("#decisions select");
    await expect(seletores).toHaveCount(2);
    await seletores.last().selectOption("nivel1");
    await seletores.last().blur();
    await capturar(page, "resumo-" + nome);
    await page.locator("#inspection").screenshot({
        path: path.join(destino, "revisao-" + nome + ".png"),
        animations: "disabled",
    });
}

async function main() {
    const app = await iniciarAplicacao();
    let browser;
    try {
        browser = await chromium.launch(chromiumOptions);
        await mkdir(destino, { recursive: true });
        const desktop = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "pt-BR" });
        const mobile = await browser.newContext({
            ...devices["iPhone 13"],
            deviceScaleFactor: 1,
            locale: "pt-BR",
        });
        const arquivo = await arquivoFicticio();
        for (const [contexto, nome] of [[desktop, "desktop"], [mobile, "mobile"]]) {
            const page = await contexto.newPage();
            await page.goto(app.url);
            if (process.argv.includes("--preservacao")) {
                await capturarPreservacao(page, arquivo, nome);
                continue;
            }
            if (fluxoCompleto && nome === "desktop") {
                await expect(page.locator("#limit")).toHaveText(".docx · até 20 MiB");
                await capturar(page, "documento", false);
            }
            await seletorArquivo(page).setInputFiles(arquivo);
            await continuar(page).click();
            await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escolha um perfil");
            if (fluxoCompleto) await capturar(page, nome, nome === "mobile");
            if (fluxoCompleto && nome === "desktop") {
                await continuar(page).click();
                await preencherCapa(page);
                await capturar(page, "configuracoes", false);
                await continuar(page).click();
                const download = page.waitForEvent("download");
                await baixar(page).click();
                if (await (await download).failure()) throw new Error("Falha no download de exemplo.");
                await expect(baixar(page)).toBeEnabled();
                await capturar(page, "exportacao", false);
                await page.goto(app.url);
                await seletorArquivo(page).setInputFiles(arquivo);
                await continuar(page).click();
            }
            await duplicarPerfil(page, "Relatório de campo");
            await continuar(page).click();
            await ajustarRelatorio(page);
            await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
            await personalizar(page).click();
            for (const id of ["#editor-paragrafo", "#editor-pagina", "#editor-preliminares"]) {
                await page.locator(id + " summary").click();
            }
            await expect(page.locator("#estilo-fonte")).toHaveValue("Georgia");
            await page.locator("#editor-title").evaluate(elemento => elemento.blur());
            await capturar(page, "editor-" + nome, true);
        }
        console.log("Capturas salvas em " + destino + " com Chromium " + browser.version() + ".");
    } finally {
        await browser?.close();
        await app.fechar();
    }
}

main().catch(erro => {
    console.error(erro);
    process.exitCode = 1;
});
