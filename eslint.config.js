const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
    { ignores: [".next/**"] },
    js.configs.recommended,
    {
        files: ["**/*.js"],
        ignores: ["script.js", "public/editor.js"],
        languageOptions: { sourceType: "commonjs", globals: globals.node },
    },
    {
        files: ["script.js", "public/editor.js"],
        languageOptions: { sourceType: "script", globals: globals.browser },
    },
];
