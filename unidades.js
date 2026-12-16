const { dimensoesDaPagina } = require("./public/configuracao");

const cmParaTwips = cm => Math.round(cm * 1440 / 2.54);
const ptParaTwips = pt => Math.round(pt * 20);
const ptParaMeiosPontos = pt => Math.round(pt * 2);
const fatorParaEntrelinhas = fator => Math.round(fator * 240);

module.exports = { cmParaTwips, ptParaTwips, ptParaMeiosPontos, fatorParaEntrelinhas, dimensoesDaPagina };
