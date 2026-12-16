"use strict";

const query = selector => document.querySelector(selector);
const buttons = [...document.querySelectorAll("nav button")];
const pages = document.querySelectorAll("[data-page]");
const titles = ["Selecione um documento", "Escolha um perfil", "Configure o documento", "Revise e exporte"];
const actions = ["Escolher perfil", "Configurar documento", "Revisar DOCX", "Baixar DOCX"];
const picker = query("#file-upload");
const next = query("#format-button");
const back = query("#back");
const statusLine = query("#status");
const errorLine = query("#error");
const { criarRepositorio, LIMITE_BYTES_PERFIL } = globalThis.FormarePerfis;
const { dadosDocumento, resolverConfiguracao } = globalThis.FormareConfig;
const editor = globalThis.FormareEditor;
const repository = criarRepositorio();
const icons = { abnt: "cap", apa: "book", tecnico: "document", profissional: "document", escolar: "cap", custom: "sliders" };
let current = 0;
let reached = 0;
let selected = repository.obter(repository.padrao);
let temporaryConfig;
let file = null;
let busy = false;
let limit;

function preferences() {
    try {
        return JSON.parse(localStorage.getItem("formare")) || {};
    } catch {
        return {};
    }
}

const saved = preferences();
const light = matchMedia("(prefers-color-scheme: light)");
light.onchange = () => applyPreferences();
const theme = query("#theme");
const compact = query("#compact");
theme.value = ["light", "system"].includes(saved.theme) ? saved.theme : "dark";
compact.checked = saved.compact === true;

function applyPreferences(event) {
    const root = document.documentElement;
    root.dataset.theme = theme.value;
    root.classList.toggle("light", theme.value === "light" || (theme.value === "system" && light.matches));
    root.classList.toggle("compact", compact.checked);
    if (event) {
        try {
            localStorage.setItem("formare", JSON.stringify({
                ...preferences(), theme: theme.value, compact: compact.checked,
            }));
        } catch {
            statusLine.textContent = "Preferências aplicadas apenas nesta sessão.";
        }
    }
}
applyPreferences();
theme.onchange = compact.onchange = applyPreferences;
for (const button of document.querySelectorAll("[data-modal]")) {
    button.onclick = () => document.getElementById(button.dataset.modal).showModal();
}

function inform(message) {
    errorLine.textContent = "";
    statusLine.classList.remove("sr-only");
    statusLine.textContent = message;
}

function fail(message) {
    statusLine.textContent = "";
    errorLine.textContent = message;
    errorLine.focus();
}

function size(bytes) {
    const unit = bytes >= 1048576 ? 1048576 : bytes >= 1024 ? 1024 : 1;
    return (bytes / unit).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) +
        (unit === 1048576 ? " MiB" : unit === 1024 ? " KiB" : " B");
}

async function readLimit() {
    try {
        const response = await fetch("/configuracao");
        const { limiteUpload } = await response.json();
        if (!response.ok || !(limiteUpload > 0)) throw new Error();
        limit = limiteUpload;
        query("#limit").textContent = ".docx · até " + size(limit);
    } catch {
        query("#limit").textContent = ".docx · padrão de 20 MiB, sujeito ao limite do servidor";
    }
}
readLimit().then(renderSummary);

const activeConfig = () => temporaryConfig ?? selected.configuracao;
const legacyIds = { titulo: "input-title", autores: "input-author", instituicao: "input-institution" };
const dataInput = id => query("#" + (legacyIds[id] || "dados-" + id));

function details(config) {
    const body = config.estilos.corpo;
    return body.fonte + " · " + body.tamanho + " pt · Entrelinhas " + body.entrelinhas.toLocaleString("pt-BR");
}

function createDataFields() {
    for (const [id, name] of Object.entries(dadosDocumento)) {
        if (legacyIds[id]) continue;
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.id = "dados-" + id;
        input.maxLength = 240;
        input.autocomplete = "off";
        label.textContent = name;
        label.append(input);
        query(id === "cabecalho" || id === "rodape" ? "#band-data" : "#extra-data").append(label);
    }
}

function updateDataVisibility() {
    const config = activeConfig();
    const preliminares = config.capa || config.folhaRosto;
    query("#cover-data").hidden = !preliminares;
    for (const faixa of ["cabecalho", "rodape"]) {
        dataInput(faixa).closest("label").hidden = !config.pagina[faixa].ativo;
    }
    query("#band-data").hidden = !config.pagina.cabecalho.ativo && !config.pagina.rodape.ativo;
    query("#data-inactive").hidden = preliminares || !query("#band-data").hidden;
}

function renderSummary() {
    const config = activeConfig();
    const description = details(config);
    query("#summary").textContent = current ? "Perfil selecionado" : "Formato de entrada";
    query("#choice").textContent = current ? selected.nome : query("#limit").textContent;
    query("#settings").textContent = current ? description : "";
    query("#config-description").textContent = selected.nome + " · " + description +
        (temporaryConfig ? " · Ajustes desta sessão" : "");
    updateDataVisibility();
    if (current === 3) {
        query("#profile-info").textContent = selected.nome + " · " + description;
        for (const [id, alvo] of [["titulo", "title"], ["autores", "author"], ["instituicao", "institution"]]) {
            query("#" + alvo + "-info").textContent = (config.capa || config.folhaRosto) && dataInput(id).value || "Em branco";
        }
    }
}

function controls() {
    next.disabled = busy || (!file && current !== 1);
    back.disabled = picker.disabled = query("#replace").disabled = query("#remove").disabled = busy;
    buttons.forEach((button, index) => {
        button.disabled = busy || index > reached || (index === 3 && !file);
        if (current === index) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
    });
    next.querySelector("span").textContent = busy ? "Processando…" : actions[current];
    next.querySelector("use").setAttribute("href", current === 3 ? "#upload" : "#arrow");
    next.querySelector("svg").classList.toggle("rotate-180", current === 3);
}

function show(index, focus = true) {
    if (busy || (index === 3 && !file)) return;
    if (index === 3 && editor.alterado()) {
        return fail("Aplique, salve ou cancele as alterações do perfil antes de exportar.");
    }
    current = index;
    reached = Math.max(reached, current);
    errorLine.textContent = statusLine.textContent = "";
    pages.forEach((page, i) => { page.hidden = i !== current; });
    query("#step").textContent = buttons[index].textContent;
    query("#progress").textContent = (index + 1) + " de " + pages.length;
    query("h1").textContent = titles[index];
    query("#loaded").hidden = query("#file").hidden = !file;
    query("#upload-label").hidden = picker.hidden = Boolean(file) || index !== 0;
    query("#pick-to-finish").hidden = Boolean(file);
    query("#filename").textContent = file?.name || "";
    query("#size").textContent = file ? size(file.size) : "";
    back.hidden = index === 0;
    renderSummary();
    controls();
    if (focus) query("h1").focus();
}

function selectFile(files) {
    if (busy || !files.length) return;
    statusLine.textContent = "";
    const candidate = files[0];
    if (files.length !== 1 || !/\.docx$/i.test(candidate.name)) return fail("Selecione um único arquivo .docx.");
    if (!candidate.size) return fail("O arquivo está vazio. Selecione um DOCX com texto.");
    if (candidate.size > limit) return fail("Escolha um arquivo de até " + size(limit) + ".");
    file = candidate;
    show(current, false);
    query("#replace").focus();
    statusLine.textContent = "Arquivo selecionado. " + file.name;
    statusLine.classList.add("sr-only");
}

picker.onchange = () => {
    selectFile(picker.files);
    picker.value = "";
};
query("#replace").onclick = query("#attach-to-profile").onclick = () => picker.click();
query("#browse-profiles").onclick = () => show(1);
query("#remove").onclick = () => {
    file = null;
    reached = 0;
    show(0, false);
    picker.focus();
    statusLine.textContent = "Arquivo removido.";
};
for (const target of [query("#upload-label"), query("#file")]) {
    target.ondragover = event => {
        event.preventDefault();
        if (!busy) target.classList.add("dragging");
    };
    target.ondragleave = () => target.classList.remove("dragging");
    target.ondrop = event => {
        event.preventDefault();
        target.classList.remove("dragging");
        selectFile(event.dataTransfer.files);
    };
}

const search = query("#search");
const filter = query("#favorites");
const all = query("#all");
function filterCards(onlyFavorites = filter.ariaPressed === "true") {
    filter.ariaPressed = String(onlyFavorites);
    all.ariaPressed = String(!onlyFavorites);
    let count = 0;
    for (const card of document.querySelectorAll("#profiles .card")) {
        card.hidden = (onlyFavorites && card.dataset.favorito !== "true") ||
            !card.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
        if (!card.hidden) count++;
    }
    query("#count").textContent = count + (count === 1 ? " perfil" : " perfis");
    query("#empty").hidden = count !== 0;
}

function showStorageNotice() {
    const notice = query("#storage-warning");
    notice.textContent = repository.aviso;
    notice.hidden = !repository.aviso;
}

function profileActions() {
    query("#default-profile").disabled = selected.id === repository.padrao;
    for (const id of ["#rename-profile", "#delete-profile", "#restore-profile"]) query(id).disabled = selected.original;
    query("#last-profile").hidden = !repository.ultima;
    showStorageNotice();
    renderSummary();
}

function choose(profile, config, focar = false) {
    if (!editor.confirmarDescarte()) return false;
    editor.fechar(false);
    selected = profile;
    temporaryConfig = config;
    if (focar) {
        search.value = "";
        filterCards(false);
        renderCards();
        document.getElementById(selected.id).querySelector("input").focus();
    } else {
        profileActions();
    }
    return true;
}

function createCard(profile) {
    const card = query("#card").content.firstElementChild.cloneNode(true);
    const radio = card.querySelector("input");
    const favorite = card.querySelector("button");
    card.id = profile.id;
    card.dataset.favorito = String(profile.favorito);
    card.querySelector("use").setAttribute("href", "#" + (icons[profile.id] || "sliders"));
    card.querySelector("strong").textContent = profile.nome;
    if (profile.id === repository.padrao) {
        const tag = document.createElement("span");
        tag.className = "default-tag";
        tag.textContent = "Padrão";
        card.querySelector("strong").after(tag);
    }
    card.querySelector(".purpose").textContent = profile.descricao;
    card.querySelector(".mono").textContent = details(profile.configuracao);
    radio.setAttribute("aria-label", profile.nome);
    radio.setAttribute("aria-describedby", profile.id + "-details");
    card.querySelector("label > span:last-of-type").id = profile.id + "-details";
    radio.value = profile.id;
    radio.checked = profile.id === selected.id;
    radio.onchange = () => {
        if (!choose(profile)) {
            const previous = document.getElementById(selected.id).querySelector("input");
            previous.checked = true;
            previous.focus();
        }
    };
    favorite.setAttribute("aria-label", "Favoritar " + profile.nome);
    favorite.ariaPressed = String(profile.favorito);
    favorite.onclick = () => {
        card.dataset.favorito = String(repository.favoritar(profile.id));
        favorite.ariaPressed = card.dataset.favorito;
        showStorageNotice();
        filterCards();
        if (card.hidden) filter.focus();
    };
    query("#profiles").append(card);
}

function renderCards() {
    for (const card of document.querySelectorAll("#profiles .card")) card.remove();
    repository.perfis.forEach(createCard);
    filterCards();
    profileActions();
}

all.onclick = () => filterCards(false);
filter.onclick = () => filterCards(true);
search.hidden = false;
search.oninput = () => filterCards();
document.addEventListener("keydown", event => {
    if (current !== 1 || event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest("dialog,input,textarea,select,[contenteditable]")) return;
    event.preventDefault();
    search.focus();
});

function download(blob, name = "formatado.docx") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.append(link);
    try {
        link.click();
    } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
}

const nameDialog = query("#profile-name-dialog");
const nameInput = query("#profile-name");
let namedAction;

function askName(action, value, complete) {
    namedAction = complete;
    query("#profile-name-title").textContent = action + " perfil";
    query("#confirm-name").textContent = action;
    query("#name-error").textContent = "";
    nameInput.value = value;
    nameDialog.showModal();
    nameInput.select();
}

query("#close-name").onclick = () => nameDialog.close();
query("#profile-name-form").onsubmit = event => {
    event.preventDefault();
    try {
        namedAction(nameInput.value);
    } catch (error) {
        query("#name-error").textContent = error.message;
        nameInput.focus();
    }
};

function manage(operation) {
    try { operation(); }
    catch (error) { fail(error.message); }
}

function prepareProfileChange() {
    if (!editor.confirmarDescarte()) return false;
    editor.fechar(false);
    return true;
}

function created(profile, message, focus = true) {
    nameDialog.close();
    choose(profile, undefined, focus);
    if (!focus) renderCards();
    inform(message);
}

query("#create-profile").onclick = () => {
    if (prepareProfileChange()) askName("Criar", "", name => created(
        repository.criar(name, { versao: 1, base: "custom" }), "Perfil criado a partir de Personalizado.",
    ));
};
query("#duplicate-profile").onclick = () => {
    if (prepareProfileChange()) askName("Duplicar", "", name => created(
        repository.criar(name, activeConfig()), "Cópia do perfil criada.",
    ));
};
query("#rename-profile").onclick = () => {
    if (prepareProfileChange()) askName("Renomear", selected.nome, name => created(
        repository.renomear(selected.id, name), "Perfil renomeado.",
    ));
};
query("#delete-profile").onclick = () => manage(() => {
    if (!confirm("Excluir o perfil “" + selected.nome + "”?") || !prepareProfileChange()) return;
    repository.excluir(selected.id);
    choose(repository.obter(repository.padrao), undefined, true);
    inform("Perfil excluído.");
});
query("#restore-profile").onclick = () => manage(() => {
    if (!confirm("Restaurar este perfil aos valores da predefinição base?") || !prepareProfileChange()) return;
    choose(repository.restaurar(selected.id), undefined, true);
    inform("Perfil restaurado.");
});
query("#default-profile").onclick = () => manage(() => {
    repository.definirPadrao(selected.id);
    renderCards();
    document.getElementById(selected.id).querySelector("input").focus();
    inform("Perfil padrão atualizado.");
});
query("#last-profile").onclick = () => manage(() => {
    const ultima = repository.ultima;
    if (choose(repository.obter(ultima.id), ultima.configuracao, true)) inform("Última configuração aplicada.");
});
query("#export-profile").onclick = () => manage(() => {
    const json = repository.exportar(selected.id, activeConfig());
    download(new Blob([json], { type: "application/json" }), "perfil-formare.json");
    inform("Perfil JSON preparado para download.");
});
const importPicker = query("#import-picker");
query("#import-profile").onclick = () => importPicker.click();
importPicker.onchange = async () => {
    const [candidate] = importPicker.files;
    importPicker.value = "";
    if (!candidate) return;
    try {
        if (candidate.size > LIMITE_BYTES_PERFIL) throw new Error("O perfil JSON excede o limite de 64 KiB.");
        const text = await candidate.text();
        if (!editor.confirmarDescarte()) return;
        const profile = repository.importar(text);
        editor.fechar(false);
        choose(profile, undefined, true);
        inform("Perfil importado.");
    } catch (error) {
        fail(error.message);
    }
};

query("#edit-profile").onclick = () => {
    if (query("#edit-profile").getAttribute("aria-expanded") === "true") {
        if (editor.confirmarDescarte()) editor.fechar();
        return;
    }
    editor.abrir(activeConfig(), selected, {
        informar: inform,
        falhar: fail,
        aplicar(config) {
            temporaryConfig = config;
            editor.fechar();
            renderSummary();
            inform("Configuração aplicada para a próxima exportação.");
        },
        salvar(config) {
            if (selected.original) {
                askName("Salvar", "", name => {
                    const profile = repository.criar(name, config);
                    editor.fechar();
                    created(profile, "Perfil salvo.", false);
                    query("#edit-profile").focus();
                });
            } else {
                selected = repository.salvar(selected.id, config);
                temporaryConfig = undefined;
                editor.fechar();
                renderCards();
                inform("Alterações salvas.");
            }
            if (repository.aviso) inform(repository.aviso);
        },
    });
};
window.addEventListener("beforeunload", event => {
    if (!editor.alterado()) return;
    event.preventDefault();
    event.returnValue = "";
});

function exportData() {
    const config = activeConfig();
    return Object.fromEntries(Object.keys(dadosDocumento)
        .filter(id => id === "cabecalho" || id === "rodape"
            ? config.pagina[id].ativo : config.capa || config.folhaRosto)
        .map(id => [id, dataInput(id).value]));
}

createDataFields();
renderCards();

async function exportFile() {
    if (busy || !file) return;
    busy = true;
    controls();
    statusLine.classList.remove("sr-only");
    errorLine.textContent = "";
    statusLine.textContent = "Enviando o documento para formatação local…";
    const data = new FormData();
    data.append("file", file);
    try {
        data.append("options", JSON.stringify({
            config: resolverConfiguracao(activeConfig()), dados: exportData(),
        }));
        const response = await fetch("/formatar", { method: "POST", body: data });
        if (!response.ok) {
            const { error } = await response.json();
            statusLine.textContent = "";
            return fail((error || "Falha ao formatar.") + " Confira o documento e tente novamente.");
        }
        statusLine.textContent = "Recebendo o DOCX formatado…";
        download(await response.blob());
        repository.registrarUltima(selected.id, activeConfig());
        profileActions();
        statusLine.textContent = "Documento formatado. Download solicitado ao navegador." +
            (repository.aviso ? " " + repository.aviso : "");
    } catch {
        statusLine.textContent = "";
        fail("Envio ou download interrompido. Confira o servidor local e tente novamente.");
    } finally {
        busy = false;
        controls();
        if (!errorLine.textContent) next.focus();
    }
}
buttons.forEach((button, index) => { button.onclick = () => show(index); });
back.onclick = () => show(current - 1);
next.onclick = () => current === 3 ? exportFile() : show(current + 1);
show(0, false);
