"use strict";

const query = selector => document.querySelector(selector);
const buttons = [...document.querySelectorAll("nav button")];
const pages = document.querySelectorAll("[data-page]");
const titles = ["Selecione um documento", "Escolha um perfil", "Configure a capa", "Revise e exporte"];
const actions = ["Escolher perfil", "Configurar capa", "Revisar DOCX", "Baixar DOCX"];
const picker = query("#file-upload");
const next = query("#format-button");
const back = query("#back");
const statusLine = query("#status");
const errorLine = query("#error");
const profiles = [
    { id: "abnt", icon: "cap", name: "ABNT", purpose: "Trabalhos acadêmicos · Predefinição parcial", details: "Times New Roman · 12 pt · Entrelinhas 1,5" },
    { id: "apa", icon: "book", name: "APA", purpose: "Artigos científicos · Predefinição parcial", details: "Arial · 11 pt · Entrelinhas duplas" },
    { id: "custom", icon: "sliders", name: "Personalizado", purpose: "Textos gerais · Configuração fixa", details: "Calibri · 13 pt · Entrelinhas duplas" },
];
let current = 0;
let reached = 0;
let selected = profiles[0];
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
const favorites = new Set(profiles.filter(p => Array.isArray(saved.favorites) && saved.favorites.includes(p.id)).map(p => p.id));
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
                theme: theme.value, compact: compact.checked, favorites: [...favorites],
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

function fail(message) {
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

function renderSummary() {
    query("#summary").textContent = current ? "Perfil selecionado" : "Formato de entrada";
    query("#choice").textContent = current ? selected.name : query("#limit").textContent;
    query("#settings").textContent = current ? selected.details : "";
    if (current === 3) {
        query("#profile-info").textContent = selected.name + " · " + selected.details;
        for (const field of ["title", "author", "institution"]) {
            query("#" + field + "-info").textContent = query("#input-" + field).value || "Em branco";
        }
    }
}

function controls() {
    next.disabled = busy || !file;
    back.disabled = picker.disabled = query("#replace").disabled = query("#remove").disabled = busy;
    buttons.forEach((button, index) => {
        button.disabled = busy || index > reached;
        if (current === index) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
    });
    next.querySelector("span").textContent = busy ? "Processando…" : actions[current];
    next.querySelector("use").setAttribute("href", current === 3 ? "#upload" : "#arrow");
    next.querySelector("svg").classList.toggle("rotate-180", current === 3);
}

function show(index, focus = true) {
    if (busy || (index && !file)) return;
    current = index;
    reached = file ? Math.max(reached, current) : 0;
    errorLine.textContent = statusLine.textContent = "";
    pages.forEach((page, i) => { page.hidden = i !== current; });
    query("#step").textContent = buttons[index].textContent;
    query("#progress").textContent = (index + 1) + " de " + pages.length;
    query("h1").textContent = titles[index];
    query("#loss").hidden = index !== 0 && index !== 3;
    query("#loaded").hidden = query("#file").hidden = !file;
    query("#upload-label").hidden = picker.hidden = !!file;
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
query("#replace").onclick = () => picker.click();
query("#remove").onclick = () => {
    file = null;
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
    for (const profile of profiles) {
        const card = document.getElementById(profile.id);
        card.hidden = (onlyFavorites && !favorites.has(profile.id)) ||
            !card.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
        if (!card.hidden) count++;
    }
    query("#count").textContent = count + (count === 1 ? " perfil" : " perfis");
    query("#empty").hidden = count !== 0;
}

function createCard(profile) {
    const card = query("#card").content.firstElementChild.cloneNode(true);
    const radio = card.querySelector("input");
    const favorite = card.querySelector("button");
    card.id = profile.id;
    card.querySelector("use").setAttribute("href", "#" + profile.icon);
    card.querySelector("strong").textContent = profile.name;
    card.querySelector(".purpose").textContent = profile.purpose;
    card.querySelector(".mono").textContent = profile.details;
    radio.setAttribute("aria-label", profile.name);
    radio.setAttribute("aria-describedby", profile.id + "-details");
    card.querySelector("label > span:last-of-type").id = profile.id + "-details";
    radio.value = profile.id;
    radio.checked = profile === selected;
    radio.onchange = () => {
        selected = profile;
        renderSummary();
    };
    favorite.setAttribute("aria-label", "Favoritar " + profile.name);
    favorite.ariaPressed = String(favorites.has(profile.id));
    favorite.onclick = event => {
        if (favorites.has(profile.id)) favorites.delete(profile.id);
        else favorites.add(profile.id);
        favorite.ariaPressed = String(favorites.has(profile.id));
        applyPreferences(event);
        filterCards();
        if (card.hidden) filter.focus();
    };
    query("#profiles").append(card);
}
profiles.forEach(createCard);
all.onclick = () => filterCards(false);
filter.onclick = () => filterCards(true);
search.hidden = profiles.length <= 6;
search.oninput = () => filterCards();
document.addEventListener("keydown", event => {
    if (current !== 1 || search.hidden || event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest("dialog,input,textarea,select,[contenteditable]")) return;
    event.preventDefault();
    search.focus();
});
filterCards();

function download(blob) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "formatado.docx";
    document.body.append(link);
    try {
        link.click();
    } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
}

async function exportFile() {
    if (busy || !file) return;
    busy = true;
    controls();
    statusLine.classList.remove("sr-only");
    errorLine.textContent = "";
    statusLine.textContent = "Enviando o documento para formatação local…";
    const data = new FormData();
    data.append("file", file);
    data.append("options", JSON.stringify({
        style: selected.id, title: query("#input-title").value,
        author: query("#input-author").value, institution: query("#input-institution").value,
    }));
    try {
        const response = await fetch("/formatar", { method: "POST", body: data });
        if (!response.ok) {
            const { error } = await response.json();
            statusLine.textContent = "";
            return fail((error || "Falha ao formatar.") + " Confira o documento e tente novamente.");
        }
        statusLine.textContent = "Recebendo o DOCX formatado…";
        download(await response.blob());
        statusLine.textContent = "Documento formatado. Download solicitado ao navegador.";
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
