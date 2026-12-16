// Uma tarefa síncrona que não pode ser cancelada por um timer próprio.
process.once("message", () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10000));
