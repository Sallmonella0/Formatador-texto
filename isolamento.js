const processos = require("node:child_process");
const { readFile } = require("node:fs/promises");

const memoria = { status: 413, error: "O documento excedeu o limite de memória." };
const falha = { status: 500, error: "Não foi possível concluir o processamento." };

function executar(pedido, signal, modulo = require.resolve("./trabalho")) {
    const { limites } = pedido;
    const filho = processos.fork(modulo, [], {
        execArgv: ["--permission", "--allow-fs-read=" + __dirname,
            "--max-old-space-size=" + limites.heapMiB],
        serialization: "advanced",
        stdio: ["ignore", "ignore", "ignore", "ipc"],
        env: {},
    });

    return new Promise(resolve => {
        let resposta, motivo;
        function parar(erro) {
            motivo ??= erro;
            filho.kill("SIGKILL");
        }
        const cancelar = () => parar(falha);
        const prazo = setTimeout(() => parar({
            status: 504, error: "O processamento demorou demais. Tente um documento menor.",
        }), limites.processamentoMs);
        // No Linux a leitura externa continua mesmo durante código síncrono no filho.
        let monitor;
        if (process.platform === "linux") {
            monitor = setInterval(async () => {
                const dados = await readFile("/proc/" + filho.pid + "/status", "utf8").catch(() => "");
                const kb = dados.match(/VmRSS:\s+(\d+)/)?.[1];
                if (Number(kb) * 1024 > limites.rss) parar(memoria);
            }, limites.amostraMs);
        }
        signal.addEventListener("abort", cancelar);
        filho.once("message", mensagem => { resposta = mensagem; });
        filho.on("error", cancelar);
        // A vaga continua ocupada até terminar o processo e fechar o canal IPC.
        filho.once("close", (codigo, sinal) => {
            clearTimeout(prazo);
            clearInterval(monitor);
            signal.removeEventListener("abort", cancelar);
            if (codigo === 42 || sinal === "SIGABRT") return resolve(motivo ?? memoria);
            resolve(motivo ?? (codigo === 0 && resposta ? resposta : falha));
        });
        if (signal.aborted) cancelar();
        else filho.send(pedido, erro => { if (erro) cancelar(); });
    });
}

module.exports = { executar };
