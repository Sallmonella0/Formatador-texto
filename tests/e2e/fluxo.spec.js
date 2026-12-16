/* global DataTransfer, document, getComputedStyle, innerHeight, innerWidth */

const { readFile } = require("node:fs/promises");
const { test: base, expect } = require("@playwright/test");
const { atributo, elementos } = require("../fixtures/xml");
const {
    iniciarAplicacao, arquivoFicticio, continuar, baixar, seletorArquivo, perfil,
    preencherCapa, capaFicticia, paragrafosFicticios,
    personalizar, duplicarPerfil, abrirSecao, ajustarRelatorio, lerDownload,
} = require("./support");

const test = base.extend({
    // eslint-disable-next-line no-empty-pattern -- Playwright exige desestruturar as fixtures mesmo sem dependências.
    endereco: [async ({}, use) => {
        const app = await iniciarAplicacao();
        try {
            await use(app.url);
        } finally {
            await app.fechar();
        }
    }, { scope: "worker" }],
    // eslint-disable-next-line no-empty-pattern -- Esta fixture também não usa dependências.
    arquivo: [async ({}, use) => {
        await use(await arquivoFicticio());
    }, { scope: "worker" }],
});

const larguras = [320, 360, 390, 412, 768, 1024, 1280, 1366, 1440, 1920, 2560];
const titulo = page => page.getByRole("heading", { level: 1 });
const voltar = page => page.getByRole("button", { name: "Voltar", exact: true });
const mensagemErro = page => page.locator("#error");
const areaEnvio = page => page.locator("#upload-label");

async function avancarParaExportacao(page, arquivo) {
    await seletorArquivo(page).setInputFiles(arquivo);
    for (let etapa = 0; etapa < 3; etapa += 1) {
        await continuar(page).click();
    }
    await expect(titulo(page)).toHaveText("Revise e exporte");
}

async function soltar(page, arquivo) {
    const dataTransfer = await page.evaluateHandle(({ bytes, name, mimeType }) => {
        const dados = new DataTransfer();
        dados.items.add(new File([new Uint8Array(bytes)], name, { type: mimeType }));
        return dados;
    }, { bytes: [...arquivo.buffer], name: arquivo.name, mimeType: arquivo.mimeType });
    try {
        await areaEnvio(page).dispatchEvent("dragenter", { dataTransfer });
        await areaEnvio(page).dispatchEvent("dragover", { dataTransfer });
        await areaEnvio(page).dispatchEvent("drop", { dataTransfer });
    } finally {
        await dataTransfer.dispose();
    }
}

async function esperarLarguraSemRolagem(page, largura) {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
        message: "A página deve caber em " + largura + " px",
    }).toBe(largura);
}

test("abre o seletor por teclado, anuncia etapas e preserva arquivo, perfil e capa ao voltar", async ({
    page, endereco, arquivo,
}) => {
    await page.goto(endereco);
    const input = seletorArquivo(page);
    await expect(input).toHaveAccessibleName("Selecionar arquivo");
    await expect(continuar(page)).toBeDisabled();
    for (let passagem = 0; passagem < 12; passagem += 1) {
        await page.keyboard.press("Tab");
        if (await input.evaluate(campo => campo === document.activeElement)) break;
    }
    await expect(input).toBeFocused();
    await expect.poll(() => input.evaluate(campo => campo.matches(":focus-visible"))).toBe(true);

    const seletor = page.waitForEvent("filechooser");
    await page.keyboard.press("Enter");
    await (await seletor).setFiles(arquivo);
    await expect(page.getByText(arquivo.name, { exact: true })).toBeVisible();

    await continuar(page).click();
    await expect(titulo(page)).toHaveText("Escolha um perfil");
    await expect(titulo(page)).toBeFocused();
    await expect(page.locator("[aria-current=step]")).toContainText("Formatação");
    await expect(perfil(page, "ABNT")).toBeChecked();
    await perfil(page, "ABNT").focus();
    await page.keyboard.press("ArrowRight");
    await expect(perfil(page, "APA")).toBeChecked();

    await continuar(page).click();
    await expect(titulo(page)).toBeFocused();
    await preencherCapa(page);
    await continuar(page).click();
    await expect(titulo(page)).toBeFocused();

    await voltar(page).click();
    await expect(page.getByRole("textbox", { name: "Título", exact: true })).toHaveValue(capaFicticia.title);
    await expect(page.getByRole("textbox", { name: "Autor", exact: true })).toHaveValue(capaFicticia.author);
    await expect(page.getByRole("textbox", { name: "Instituição", exact: true })).toHaveValue(capaFicticia.institution);
    await voltar(page).click();
    await expect(perfil(page, "APA")).toBeChecked();
    await voltar(page).click();
    await expect(page.getByText(arquivo.name, { exact: true })).toBeVisible();
});

test("aceita arquivo arrastado, troca via seletor e remove a seleção em 320 px", async ({
    page, endereco, arquivo,
}) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto(endereco);
    const nomeLongo = "inventario" + "a".repeat(195) + ".docx";
    await soltar(page, { ...arquivo, name: nomeLongo });
    await expect(page.getByText(nomeLongo, { exact: true })).toBeVisible();
    await expect(continuar(page)).toBeEnabled();
    await esperarLarguraSemRolagem(page, 320);

    const seletor = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Trocar arquivo", exact: true }).click();
    await (await seletor).setFiles(arquivo);
    await expect(page.getByText(arquivo.name, { exact: true })).toBeVisible();
    await expect(page.getByText(nomeLongo, { exact: true })).toBeHidden();

    await page.getByRole("button", { name: "Remover arquivo", exact: true }).click();
    await expect(page.getByText(arquivo.name, { exact: true })).toBeHidden();
    await expect(continuar(page)).toBeDisabled();
});

test("anuncia erro de extensão e rejeição real do servidor, depois permite recuperar e baixar", async ({
    page, endereco, arquivo,
}) => {
    await page.goto(endereco);
    await soltar(page, { ...arquivo, name: "invalido.txt" });
    await expect(mensagemErro(page)).toBeVisible();
    await expect(mensagemErro(page)).toContainText(/\.docx/i);
    await expect(continuar(page)).toBeDisabled();

    await avancarParaExportacao(page, { ...arquivo, buffer: Buffer.from("exemplo corrompido") });
    const falha = page.waitForResponse(response => response.url() === endereco + "/formatar");
    await baixar(page).click();
    expect((await falha).status()).toBe(400);
    await expect(mensagemErro(page)).toBeVisible();
    await expect(mensagemErro(page)).not.toBeEmpty();
    await expect(mensagemErro(page)).toBeFocused();
    await expect(baixar(page)).toBeEnabled();

    for (let etapa = 0; etapa < 3; etapa += 1) await voltar(page).click();
    await avancarParaExportacao(page, arquivo);
    const download = page.waitForEvent("download");
    await baixar(page).click();
    expect(await (await download).failure()).toBeNull();
});

test("bloqueia segundo envio durante o pedido e anuncia atividade", async ({ page, endereco, arquivo }) => {
    await page.goto(endereco);
    await avancarParaExportacao(page, arquivo);

    const espera = Promise.withResolvers();
    let pedidos = 0;
    await page.route(endereco + "/formatar", async route => {
        pedidos += 1;
        await espera.promise;
        await route.continue();
    });
    try {
        const requisicao = page.waitForRequest(endereco + "/formatar");
        await baixar(page).click();
        const enviada = await requisicao;
        expect(enviada.method()).toBe("POST");
        const emProcessamento = page.getByRole("button", { name: "Processando…", exact: true });
        await expect(emProcessamento).toBeDisabled();
        await expect(page.locator("#status")).not.toBeEmpty();
        await expect(page.locator("#status")).toHaveRole("status");
        await emProcessamento.evaluate(botao => botao.click());
        const download = page.waitForEvent("download");
        espera.resolve();
        expect(await (await download).failure()).toBeNull();
        await expect(baixar(page)).toBeEnabled();
        expect(pedidos).toBe(1);
    } finally {
        espera.resolve();
    }
});

for (const [nome, fonte, tamanho, temCapa] of [
    ["ABNT", "Times New Roman", "24", true],
    ["APA", "Arial", "22", true],
    ["Relatório técnico", "Cambria", "22", true],
    ["Documento profissional", "Calibri", "22", false],
    ["Escolar", "Arial", "24", true],
    ["Personalizado", "Calibri", "26", true],
]) {
    test("faz upload e baixa DOCX válido com o perfil " + nome, async ({ page, endereco, arquivo }) => {
        const pedidosExternos = [];
        let uploads = 0;
        page.on("request", request => {
            if (!request.url().startsWith(endereco + "/")) pedidosExternos.push(request.url());
            if (request.method() === "POST" && request.url() === endereco + "/formatar") uploads += 1;
        });
        await page.goto(endereco);
        await expect(page.getByText(/guarde o original/i).filter({ visible: true })).toBeVisible();
        await seletorArquivo(page).setInputFiles(arquivo);
        await continuar(page).click();
        await perfil(page, nome).focus();
        await page.keyboard.press("Space");
        await expect(perfil(page, nome)).toBeChecked();
        await continuar(page).click();
        if (temCapa) await preencherCapa(page);
        await continuar(page).click();

        await expect(titulo(page)).toHaveText("Revise e exporte");
        expect(uploads).toBe(0);
        const recebimento = page.waitForResponse(endereco + "/formatar");
        const download = page.waitForEvent("download");
        await baixar(page).click();
        const resposta = await recebimento;
        expect(resposta.status()).toBe(200);
        expect(resposta.headers()["cache-control"]).toBe("no-store");

        const resultado = await download;
        expect(resultado.suggestedFilename()).toMatch(/\.docx$/i);
        const { corpo, estilo, preliminares, secoes } = await lerDownload(resultado);
        expect(corpo.map(paragrafo => paragrafo.textContent)).toEqual(paragrafosFicticios);
        expect(preliminares).toEqual(temCapa ? [
            capaFicticia.institution, capaFicticia.author, capaFicticia.title,
        ] : []);
        expect(secoes).toHaveLength(temCapa ? 2 : 1);
        const corpoId = atributo(corpo[1], "w:pStyle", "w:val");
        expect(corpoId).toBe("FormareCorpo");
        expect(atributo(estilo(corpoId), "w:rFonts", "w:ascii")).toBe(fonte);
        expect(atributo(estilo(corpoId), "w:sz", "w:val")).toBe(tamanho);
        expect(uploads).toBe(1);
        expect(pedidosExternos).toEqual([]);
    });
}

test("reflui em onze larguras na seleção de documento e de perfil", async ({ page, endereco, arquivo }) => {
    await page.goto(endereco);
    await seletorArquivo(page).setInputFiles({ ...arquivo, name: "a".repeat(205) + ".docx" });
    for (const largura of larguras) {
        await page.setViewportSize({ width: largura, height: 768 });
        await esperarLarguraSemRolagem(page, largura);
    }

    await continuar(page).click();
    for (const largura of larguras) {
        await page.setViewportSize({ width: largura, height: 768 });
        await esperarLarguraSemRolagem(page, largura);
        await expect(perfil(page, "ABNT")).toBeChecked();
    }
});

test("persiste tema, densidade e favoritos e fecha diálogos com Escape", async ({ page, endereco, arquivo }) => {
    await page.goto(endereco);
    const raiz = page.locator("html");
    await expect(raiz).toHaveAttribute("data-theme", "dark");

    const tema = page.getByRole("button", { name: "Tema", exact: true });
    await tema.click();
    await page.getByRole("dialog").getByRole("combobox", { name: "Tema", exact: true }).selectOption("light");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(tema).toBeFocused();
    await expect(raiz).toHaveAttribute("data-theme", "light");

    await page.getByRole("button", { name: "Preferências", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Modo compacto", { exact: true }).check();
    await page.keyboard.press("Escape");
    await page.reload();
    await expect(raiz).toHaveAttribute("data-theme", "light");
    await expect(raiz).toHaveClass(/\bcompact\b/);

    await tema.click();
    await page.getByRole("dialog").getByRole("combobox", { name: "Tema", exact: true }).selectOption("system");
    await page.keyboard.press("Escape");
    await expect(raiz).toHaveAttribute("data-theme", "system");

    await seletorArquivo(page).setInputFiles(arquivo);
    await continuar(page).click();
    await expect(page.getByText("6 perfis", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Favoritar APA", exact: true }).click();
    await page.getByRole("button", { name: "Favoritos", exact: true }).click();
    await expect(perfil(page, "APA")).toBeVisible();
    await expect(perfil(page, "Personalizado")).toBeHidden();
    await expect(page.getByText("1 perfil", { exact: true })).toBeVisible();

    await page.reload();
    await seletorArquivo(page).setInputFiles(arquivo);
    await continuar(page).click();
    await page.getByRole("button", { name: "Favoritos", exact: true }).click();
    await expect(perfil(page, "APA")).toBeVisible();
});

test("mantém contraste da ação principal e respeita movimento reduzido", async ({ page, endereco, arquivo }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto(endereco);
    await seletorArquivo(page).setInputFiles(arquivo);
    const botao = continuar(page);
    const cores = () => botao.evaluate(elemento => {
        const estilo = getComputedStyle(elemento);
        return { texto: estilo.color, fundo: estilo.backgroundColor, duracao: estilo.transitionDuration };
    });
    const escuro = await cores();

    await page.getByRole("button", { name: "Tema", exact: true }).click();
    await page.getByRole("dialog").getByRole("combobox", { name: "Tema", exact: true }).selectOption("system");
    await page.keyboard.press("Escape");
    const sistemaClaro = await cores();
    const fundoClaro = await page.locator("body").evaluate(elemento => getComputedStyle(elemento).backgroundColor);
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await expect.poll(() => page.locator("body").evaluate(elemento =>
        getComputedStyle(elemento).backgroundColor)).not.toBe(fundoClaro);

    function luminancia(cor) {
        const [r, g, b] = cor.match(/[\d.]+/g).slice(0, 3).map(parte => {
            const canal = Number(parte) / 255;
            return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    for (const { texto, fundo, duracao } of [escuro, sistemaClaro]) {
        expect(duracao.split(",").every(tempo => parseFloat(tempo) === 0)).toBe(true);
        const [baixa, alta] = [luminancia(texto), luminancia(fundo)].sort((a, b) => a - b);
        expect((alta + 0.05) / (baixa + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
});

test("mantém controles acessíveis com zoom CSS a 200% e em viewport equivalente", async ({
    page, endereco, arquivo,
}) => {
    for (const largura of [1366, 683]) {
        await page.setViewportSize({ width: largura, height: largura === 1366 ? 768 : 384 });
        await page.goto(endereco);
        if (largura === 1366) {
            await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
        }
        await seletorArquivo(page).setInputFiles({ ...arquivo, name: "a".repeat(205) + ".docx" });
        await esperarLarguraSemRolagem(page, largura);

        await continuar(page).click();
        await esperarLarguraSemRolagem(page, largura);
        await continuar(page).click();
        await preencherCapa(page);
        await expect(page.getByRole("textbox", { name: "Instituição" })).toBeFocused();
        await esperarLarguraSemRolagem(page, largura);

        await continuar(page).click();
        await expect(baixar(page)).toBeEnabled();
        await esperarLarguraSemRolagem(page, largura);
    }
});

test("duplica ABNT, exporta o relatório de campo herdando estilos e guarda apenas o perfil", async ({ page, endereco, arquivo }) => {
    const nome = "Relatório de campo";
    await page.goto(endereco);
    await seletorArquivo(page).setInputFiles(arquivo);
    await continuar(page).click();
    await duplicarPerfil(page, nome);
    await continuar(page).click();
    await preencherCapa(page);
    await ajustarRelatorio(page);
    await expect(page.locator("#sample-text")).toHaveCSS("font-family", "Georgia, serif");
    await page.getByRole("combobox", { name: "Estilo de texto", exact: true }).selectOption("nivel1");
    await expect(page.locator("#estilo-fonte")).toHaveValue("Times New Roman");
    await page.getByRole("combobox", { name: "Estilo de texto", exact: true }).selectOption("corpo");
    await expect(page.locator("#estilo-fonte")).toHaveValue("Georgia");

    await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
    await continuar(page).click();
    const download = page.waitForEvent("download");
    await baixar(page).click();
    const { corpo, estilo, preliminares, secoes } = await lerDownload(await download);
    expect(preliminares).toEqual([]);
    expect(secoes).toHaveLength(1);
    expect(corpo.map(p => p.textContent)).toEqual(paragrafosFicticios);
    const corpoId = atributo(corpo[1], "w:pStyle", "w:val");
    const corpoEstilo = estilo(corpoId);
    expect(corpoId).toBe("FormareCorpo");
    expect(elementos(corpo[1], "w:rFonts")).toHaveLength(0);
    expect(atributo(corpoEstilo, "w:rFonts", "w:ascii")).toBe("Georgia");
    expect(atributo(corpoEstilo, "w:sz", "w:val")).toBe("22");
    expect(atributo(corpoEstilo, "w:spacing", "w:line")).toBe("360");
    expect(atributo(corpoEstilo, "w:spacing", "w:lineRule")).toBe("auto");
    expect(Math.abs(Number(atributo(corpoEstilo, "w:ind", "w:firstLine")) - 709)).toBeLessThanOrEqual(1);
    expect(Math.abs(Number(atributo(secoes[0], "w:pgMar", "w:left")) - 1984)).toBeLessThanOrEqual(1);
    expect(atributo(estilo("Heading1"), "w:rFonts", "w:ascii")).toBe("Times New Roman");

    const armazenamento = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
    for (const dado of [arquivo.name, ...Object.values(capaFicticia)]) expect(armazenamento).not.toContain(dado);

    await page.reload();
    await expect(page.locator("#filename")).toBeEmpty();
    await expect(continuar(page)).toBeDisabled();
    await page.getByRole("button", { name: "Gerenciar perfis", exact: true }).click();
    await perfil(page, nome).focus();
    await page.keyboard.press("Space");
    await expect(perfil(page, nome)).toBeChecked();
    await continuar(page).click();
    await expect(page.locator("#file")).toBeHidden();
    await expect(page.locator("#filename")).toBeEmpty();
    await expect(continuar(page)).toBeDisabled();
    await expect(page.locator("nav").getByRole("button", { name: "Exportação", exact: true })).toBeDisabled();
    await expect(page.locator("#input-title")).toHaveValue("");
    await expect(page.locator("#input-author")).toHaveValue("");
    await expect(page.locator("#input-institution")).toHaveValue("");
    await personalizar(page).click();
    await expect(page.locator("#estilo-fonte")).toHaveValue("Georgia");
    await expect(page.locator("#estilo-tamanho")).toHaveValue("11");
    await expect(page.locator("#estilo-entrelinhas")).toHaveValue("1.5");
    await expect(page.locator("#estilo-primeiraLinha")).toHaveValue("1.25");
    await expect(page.locator("#margens-esquerda")).toHaveValue("3.5");
    await expect(page.locator("#perfil-capa")).not.toBeChecked();
    await expect(page.locator("#perfil-folhaRosto")).not.toBeChecked();

    await page.getByRole("button", { name: "Cancelar alterações", exact: true }).click();
    await voltar(page).click();
    await perfil(page, "ABNT").focus();
    await page.keyboard.press("Space");
    await continuar(page).click();
    await personalizar(page).click();
    await expect(page.locator("#estilo-fonte")).toHaveValue("Times New Roman");
    await expect(page.locator("#estilo-tamanho")).toHaveValue("12");
    await expect(page.locator("#margens-esquerda")).toHaveValue("3");
    await expect(page.locator("#perfil-capa")).toBeChecked();
    await page.getByRole("button", { name: "Cancelar alterações", exact: true }).click();
    await voltar(page).click();
    await page.getByRole("button", { name: "Usar última configuração", exact: true }).click();
    await expect(perfil(page, nome)).toBeChecked();
    await continuar(page).click();
    const seletor = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Selecionar DOCX para exportar", exact: true }).click();
    await (await seletor).setFiles(arquivo);
    await expect(continuar(page)).toBeEnabled();
    await expect(page.locator("#filename")).toHaveText(arquivo.name);
});

test("editor valida a geometria, restaura uma seção e confirma antes de descartar", async ({ page, endereco, arquivo }) => {
    await page.goto(endereco);
    await seletorArquivo(page).setInputFiles(arquivo);
    await continuar(page).click();
    await duplicarPerfil(page, "Amostra de restauração");
    await continuar(page).click();
    await personalizar(page).click();
    const fonte = page.locator("#estilo-fonte");
    await fonte.selectOption("Georgia");
    await abrirSecao(page, "#editor-pagina");
    await page.locator("#margens-esquerda").fill("15");
    await page.locator("#margens-direita").fill("15");
    await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
    await expect(mensagemErro(page)).toContainText(/margen|página/i);
    await expect(mensagemErro(page)).toHaveRole("alert");
    await expect(mensagemErro(page)).toBeFocused();
    await page.getByRole("button", { name: "Restaurar página", exact: true }).click();
    await expect(page.locator("#margens-esquerda")).toHaveValue("3");
    await expect(page.locator("#margens-direita")).toHaveValue("2");
    await expect(fonte).toHaveValue("Georgia");
    await page.getByRole("button", { name: "Restaurar tipografia", exact: true }).click();
    await expect(fonte).toHaveValue("Times New Roman");

    await fonte.selectOption("Georgia");
    const cancelar = page.getByRole("button", { name: "Cancelar alterações", exact: true });
    const confirmar = async (acao, aceitar) => {
        const dialogo = page.waitForEvent("dialog");
        const clique = acao.click();
        const aviso = await dialogo;
        expect(aviso.type()).toBe("confirm");
        expect(aviso.message()).toMatch(/descartar|alterações/i);
        if (aceitar) await aviso.accept();
        else await aviso.dismiss();
        await clique;
    };
    await confirmar(cancelar, false);
    await expect(fonte).toHaveValue("Georgia");
    await voltar(page).click();
    await continuar(page).click();
    await expect(fonte).toBeVisible();
    await expect(fonte).toHaveValue("Georgia");
    await confirmar(cancelar, true);
    await expect(fonte).toBeHidden();
    await expect(personalizar(page)).toBeFocused();
    await personalizar(page).click();
    await expect(fonte).toHaveValue("Times New Roman");
});

test("editor com nome longo cabe em 320, 390, 768 e 1366 px e mantém o foco descoberto", async ({ page, endereco, arquivo }) => {
    await page.goto(endereco);
    await seletorArquivo(page).setInputFiles({ ...arquivo, name: "a".repeat(205) + ".docx" });
    await continuar(page).click();
    await duplicarPerfil(page, "L".repeat(80));
    await continuar(page).click();
    await personalizar(page).click();
    await expect(page.locator("#editor-title")).toBeFocused();
    await page.keyboard.press("Tab");
    const categoria = page.getByRole("combobox", { name: "Estilo de texto", exact: true });
    await expect(categoria).toBeFocused();
    await expect(categoria).toHaveValue("corpo");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator("#estilo-fonte")).toBeFocused();
    await expect(page.locator("#estilo-fonte")).toHaveAccessibleName("Fonte");
    await abrirSecao(page, "#editor-pagina");
    const margem = page.locator("#margens-esquerda");
    for (const largura of [320, 390, 768, 1366]) {
        await page.setViewportSize({ width: largura, height: 768 });
        await esperarLarguraSemRolagem(page, largura);
        await margem.evaluate(campo => campo.scrollIntoView({ block: "center" }));
        await margem.focus();
        await expect(margem).toBeFocused();
        await expect.poll(() => margem.evaluate(campo => {
            const { x, y, width, height } = campo.getBoundingClientRect();
            const centroX = x + width / 2;
            const centroY = y + height / 2;
            return centroX >= 0 && centroX < innerWidth && centroY >= 0 && centroY < innerHeight &&
                campo.contains(document.elementFromPoint(centroX, centroY));
        })).toBe(true);
    }
    await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
    await esperarLarguraSemRolagem(page, 1366);
    await margem.scrollIntoViewIfNeeded();
    await margem.focus();
    await expect(margem).toBeFocused();
});

test("gerencia, exporta e importa perfis JSON sem gravar autoria nem substituir um perfil", async ({ page, endereco, arquivo }) => {
    await page.goto(endereco);
    await seletorArquivo(page).setInputFiles(arquivo);
    await continuar(page).click();
    await duplicarPerfil(page, "Caderno de ensaio");
    await continuar(page).click();
    await preencherCapa(page);
    await voltar(page).click();
    const painel = page.locator(".profile-more");
    await painel.locator("summary").click();
    const baixarPerfil = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar perfil JSON", exact: true }).click();
    const json = await readFile(await (await baixarPerfil).path(), "utf8");
    const exportado = JSON.parse(json);
    expect(exportado).toMatchObject({ esquema: "formare-perfil", versao: 1, nome: "Caderno de ensaio" });
    for (const dado of [arquivo.name, ...Object.values(capaFicticia)]) expect(json).not.toContain(dado);

    const entrada = page.locator("#import-picker");
    await entrada.setInputFiles({ name: "perfil-invalido.json", mimeType: "application/json", buffer: Buffer.from("{") });
    await expect(mensagemErro(page)).not.toBeEmpty();
    await expect(perfil(page, "Caderno de ensaio")).toBeChecked();

    await entrada.setInputFiles({ name: "perfil-valido.json", mimeType: "application/json", buffer: Buffer.from(json) });
    await expect(page.getByText("8 perfis", { exact: true })).toBeVisible();
    await expect(perfil(page, "Caderno de ensaio")).not.toBeChecked();

    await page.getByRole("button", { name: "Renomear perfil", exact: true }).click();
    const dialogo = page.getByRole("dialog");
    await dialogo.getByLabel("Nome do perfil", { exact: true }).fill("Caderno de ensaio");
    await dialogo.getByRole("button", { name: "Renomear", exact: true }).click();
    await expect(dialogo).toBeVisible();
    await expect(dialogo.locator("#name-error")).not.toBeEmpty();
    await dialogo.getByLabel("Nome do perfil", { exact: true }).fill("Caderno importado");
    await dialogo.getByRole("button", { name: "Renomear", exact: true }).click();
    await expect(perfil(page, "Caderno importado")).toBeChecked();

    await page.getByRole("button", { name: "Definir como padrão", exact: true }).click();
    await page.reload();
    await seletorArquivo(page).setInputFiles(arquivo);
    await continuar(page).click();
    await expect(perfil(page, "Caderno importado")).toBeChecked();
    await page.locator(".profile-more summary").click();
    page.once("dialog", dialogo => dialogo.accept());
    await page.getByRole("button", { name: "Excluir perfil", exact: true }).click();
    await expect(perfil(page, "Caderno importado")).toHaveCount(0);
    await expect(perfil(page, "ABNT")).toBeChecked();
});
