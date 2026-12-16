const express = require('express');
const { formidable } = require('formidable');
const fs = require('fs');
const cors = require('cors');
const path = require('path');
const { formatDocx } = require('./formatDocx');

const mammoth = require("mammoth");

const app = express();
const PORT = 3001;
app.use(cors());
app.use(express.static(path.join(__dirname)));

const extractStringValue = (field) => {
    if (!field) return '';
    if (Array.isArray(field)) return field.length > 0 ? field[0] : '';
    return String(field);
};

function classificarParagrafo(texto) {
    if (/^["“«][\s\S]+["”»]$/u.test(texto) &&
        (texto.split("\n").length > 3 || texto.split(/\s+/u).length >= 40)) {
        return "CITACAO_LONGA";
    }

    const numerado = /^\d{1,2}(?:\.\d+)*\.?\s+\p{L}/u.test(texto);
    const maiusculas = /\p{Lu}/u.test(texto) && texto === texto.toUpperCase();
    const secao = /^(resumo|abstract|introdução|metodologia|resultados|discussão|conclusão|considerações finais|referências(?: bibliográficas)?)$/iu.test(texto);
    if (texto.length <= 120 && !/[.!?;]$/u.test(texto) && !texto.includes("\n") &&
        (numerado || maiusculas || secao)) {
        return "TITULO_SECCAO";
    }
    return "PARAGRAFO_NORMAL";
}

app.post('/formatar', (req, res) => {
    const form = formidable({ multiples: false, maxFileSize: 20 * 1024 * 1024 });

    form.parse(req, async (err, fields, files) => {
        if (err) {
            return res.status(500).json({ error: "Erro ao processar upload." });
        }

        const file = Array.isArray(files.file) ? files.file[0] : files.file;
        const optionsString = extractStringValue(fields.options);
        
        if (!file) return res.status(400).json({ error: "Nenhum arquivo enviado." });

        try {
            const buffer = fs.readFileSync(file.filepath);
            let options = optionsString ? JSON.parse(optionsString) : {};
            
            const style = extractStringValue(options.style);
            const title = extractStringValue(options.title);
            const author = extractStringValue(options.author);
            const institution = extractStringValue(options.institution);

            const { value } = await mammoth.extractRawText({ buffer });
            const estruturaDoTexto = value.split(/\n{2,}/)
                .map(texto => texto.trim())
                .filter(Boolean)
                .map(texto => ({ texto, tipo: classificarParagrafo(texto) }));

            const formatted = await formatDocx(
                estruturaDoTexto,
                style, 
                { title, author, institution }
            );

            res.setHeader("Content-Disposition", "attachment; filename=formatado.docx");
            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
            return res.send(formatted);

        } catch (e) {
            console.error("ERRO CRÍTICO NA FORMATAÇÃO:", e);
            return res.status(500).json({ error: `Erro interno: ${e.message}` });
        }
    });
});

module.exports = app;

if (require.main === module) app.listen(PORT, () => {
    console.log(`Servidor Node.js rodando! Acesse http://localhost:${PORT} no seu navegador.`);
});