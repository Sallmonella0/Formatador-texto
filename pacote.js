const { crc32 } = require("node:zlib");
const { fromBufferPromise } = require("yauzl");
const JSZip = require("jszip");

class LimitePacote extends Error {}

async function validarPacote(buffer, limites) {
    const zip = await fromBufferPromise(buffer, { strictFileNames: true });
    if (zip.entryCount > limites.entradas) throw new LimitePacote();
    const entradas = new Map();
    let total = 0;
    for await (const item of zip.eachEntry()) {
        total += item.uncompressedSize;
        if (total > limites.expandido) throw new LimitePacote();
        if (item.isEncrypted() || entradas.has(item.fileName) || item.fileName.includes("\0")) {
            throw new Error();
        }
        entradas.set(item.fileName, item);
    }
    if (!entradas.has("[Content_Types].xml")) throw new Error();

    // Entregar ao Mammoth apenas as partes efetivamente verificadas, sem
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

module.exports = { validarPacote, LimitePacote };
