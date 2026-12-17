const { crc32 } = require("node:zlib");
const { fromBufferPromise } = require("yauzl");
const JSZip = require("jszip");

class LimitePacote extends Error {}
// Apenas mensagens fixas desta classe podem ser enviadas ao cliente.
class ErroPacote extends Error {}

function criptografado() {
    throw new ErroPacote("Não é possível formatar um arquivo criptografado ou em formato binário antigo.");
}

async function validarPacote(buffer, limites) {
    // DOCX protegido por senha no Office usa o contêiner binário composto.
    if (buffer.subarray(0, 8).equals(Buffer.from("d0cf11e0a1b11ae1", "hex"))) criptografado();
    const zip = await fromBufferPromise(buffer, { strictFileNames: true });
    if (zip.entryCount > limites.entradas) throw new LimitePacote();
    const entradas = new Map();
    let total = 0;
    for await (const item of zip.eachEntry()) {
        total += item.uncompressedSize;
        if (total > limites.expandido) throw new LimitePacote();
        if (item.isEncrypted()) criptografado();
        // O JSZip normaliza caminhos ao carregar arquivos. Evitar que duas
        // entradas verificadas sejam reinterpretadas como uma única parte.
        if (entradas.has(item.fileName) || item.fileName.includes("\0") ||
            item.fileName.includes("//") || item.fileName.split("/").includes(".")) {
            throw new Error();
        }
        entradas.set(item.fileName, item);
    }
    if (!entradas.has("[Content_Types].xml")) throw new Error();

    // Entregar ao editor apenas as partes efetivamente verificadas, sem
    // reinterpretar o diretório ou descompactar novamente o ZIP recebido.
    const limpo = new JSZip();
    for (const [nome, item] of entradas) {
        const fluxo = await zip.openReadStreamPromise(item);
        let bytes = 0, crc = 0;
        const partes = [];
        for await (const bloco of fluxo) {
            bytes += bloco.length;
            if (bytes > item.uncompressedSize) throw new Error();
            crc = crc32(bloco, crc);
            partes.push(bloco);
        }
        if (bytes !== item.uncompressedSize || crc !== item.crc32) throw new Error();
        if (!nome.endsWith("/")) limpo.file(nome, Buffer.concat(partes), { createFolders: false });
    }
    return limpo.generateAsync({ type: "nodebuffer", compression: "STORE" });
}

module.exports = { validarPacote, LimitePacote, ErroPacote };
