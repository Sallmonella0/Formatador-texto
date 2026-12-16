const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { Document, Packer, Paragraph } = require("docx");
const mammoth = require("mammoth");
const app = require("./server");

for (const style of ["abnt", "apa"]) {
    test("Formatação local em " + style, async t => {
        const server = app.listen(0, "127.0.0.1");
        t.after(() => server.close());
        await once(server, "listening");

        const textos = ["1. Introdução", "Texto com acentuação.", "“" + "palavra ".repeat(40) + "fim”"];
        const doc = new Document({ sections: [{ children: textos.map(texto => new Paragraph(texto)) }] });
        const form = new FormData();
        form.append("file", new Blob([await Packer.toBuffer(doc)]), "teste.docx");
        form.append("options", JSON.stringify({ style, title: "Capa" }));
        const response = await fetch("http://127.0.0.1:" + server.address().port + "/formatar", {
            method: "POST", body: form
        });
        assert.equal(response.status, 200);
        const buffer = Buffer.from(await response.arrayBuffer());
        const { value } = await mammoth.extractRawText({ buffer });
        assert.deepEqual(value.split("\n").filter(Boolean), ["Capa", ...textos]);
        const html = await mammoth.convertToHtml({ buffer });
        assert.match(html.value, /<strong>1\. Introdução<\/strong>/);
        assert.match(html.value, /<p>Texto com acentuação\.<\/p>/);
    });
}
