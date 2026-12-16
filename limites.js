const MiB = 1024 ** 2;

module.exports = Object.freeze({
    arquivo: 20 * MiB,
    envelope: 128 * 1024,
    campo: 64 * 1024,
    entradas: 1024,
    expandido: 48 * MiB,
    saida: 20 * MiB,
    heapMiB: 256,
    rss: 512 * MiB,
    amostraMs: 25,
    simultaneos: 1,
    uploadMs: 30000,
    processamentoMs: 15000,
    downloadMs: 30000,
});
