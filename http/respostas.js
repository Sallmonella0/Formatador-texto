function erro(req, res, status, error) {
    if (res.destroyed || res.headersSent) return res.destroy();
    // Descartar o restante sem reter o corpo nem cortar a resposta HTTP.
    if (!req.complete) {
        const prazo = setTimeout(() => req.destroy(), 1000);
        req.once("close", () => clearTimeout(prazo));
        req.resume();
    }
    res.status(status).json({ error });
}

module.exports = { erro };
