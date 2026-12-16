const {
    AlignmentType, Footer, Header, NumberFormat, PageNumber, PageOrientation, Paragraph,
    SectionType, Tab, TextRun, XmlComponent,
} = require("docx");
const { PREDEFINICOES } = require("./public/configuracao");
const { cmParaTwips, dimensoesDaPagina, fatorParaEntrelinhas, ptParaMeiosPontos } = require("./unidades");

const ALINHAMENTOS = {
    esquerda: AlignmentType.LEFT,
    centro: AlignmentType.CENTER,
    direita: AlignmentType.RIGHT,
};

function trechos(texto, fonte) {
    return texto.replace(/\r\n?/gu, "\n").split(/(\n|\t)/u).map(parte => {
        if (parte === "\n") return new TextRun({ ...fonte, break: 1 });
        if (parte === "\t") return new TextRun({ ...fonte, children: [new Tab()] });
        return new TextRun({ ...fonte, text: parte });
    });
}

function detalhes(dados) {
    return [
        dados.tipo,
        dados.natureza,
        dados.disciplina && `Disciplina: ${dados.disciplina}`,
        dados.professor && `Professor(a): ${dados.professor}`,
        dados.orientacao && `Orientação: ${dados.orientacao}`,
        dados.coorientacao && `Coorientação: ${dados.coorientacao}`,
    ];
}

function folhasPreliminares(perfil, dados, estilo) {
    const textos = Object.fromEntries(
        Object.entries(dados).map(([campo, texto]) => [campo, texto.trim()]),
    );
    const { titulo, subtitulo, autores, instituicao, curso, cidade, ano } = textos;
    const informacoes = detalhes(textos);
    const folhaRosto = perfil.folhaRosto &&
        [autores, titulo, subtitulo, instituicao, curso, ...informacoes, cidade, ano].some(Boolean);
    const capa = [
        { texto: instituicao, negrito: true },
        { texto: curso },
        { texto: autores },
        { texto: titulo, destaque: true },
        { texto: subtitulo },
        ...(!folhaRosto ? informacoes.map(texto => ({ texto })) : []),
        { texto: cidade },
        { texto: ano },
    ];
    const rosto = [
        { texto: autores },
        { texto: titulo, destaque: true },
        { texto: subtitulo },
        { texto: instituicao },
        { texto: curso },
        ...informacoes.map(texto => ({ texto, detalhes: true })),
        { texto: cidade },
        { texto: ano },
    ];
    return [perfil.capa ? capa : [], folhaRosto ? rosto : []].map(campos =>
        campos.filter(campo => campo.texto).map(({ texto, negrito, destaque, detalhes }, indice) =>
            new Paragraph({
                alignment: detalhes ? AlignmentType.LEFT : AlignmentType.CENTER,
                spacing: { line: fatorParaEntrelinhas(estilo.entrelinhas), before: indice ? 240 : 0 },
                children: trechos(texto, {
                    font: estilo.fonte,
                    size: ptParaMeiosPontos(estilo.tamanho + (destaque ? 1 : 0)),
                    bold: Boolean(negrito || destaque),
                }),
            }),
        )).filter(folha => folha.length);
}

function faixa(Componente, opcoes, texto, numero, primeiraSemNumero, fonte) {
    const temTexto = opcoes.ativo && texto?.trim();
    if (!temTexto && !numero) return {};
    const estilo = { font: fonte, size: 20 };
    const criarFaixa = incluirNumero => {
        const children = [];
        if (temTexto) {
            children.push(new Paragraph({
                alignment: ALINHAMENTOS[opcoes.alinhamento],
                children: trechos(texto, estilo),
            }));
        }
        if (incluirNumero) {
            children.push(new Paragraph({
                alignment: ALINHAMENTOS[numero.alinhamento],
                children: [new TextRun({ ...estilo, children: [PageNumber.CURRENT] })],
            }));
        }
        return new Componente({ children: children.length ? children : [new Paragraph({})] });
    };
    return {
        default: criarFaixa(Boolean(numero)),
        ...(primeiraSemNumero && { first: criarFaixa(false) }),
    };
}

function criarSecoes(corpo, perfil, dados = {}) {
    const { pagina } = perfil;
    const estiloAuxiliar = PREDEFINICOES[perfil.base].configuracao.estilos.corpo;
    const { margens, numeracao } = pagina;
    const { largura, altura } = dimensoesDaPagina(pagina);
    const paisagem = pagina.orientacao === "paisagem";
    const size = {
        // docx troca width/height internamente ao serializar uma página paisagem.
        width: cmParaTwips(paisagem ? altura : largura),
        height: cmParaTwips(paisagem ? largura : altura),
        orientation: paisagem ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
    };
    const margin = {
        top: cmParaTwips(margens.superior),
        right: cmParaTwips(margens.direita),
        bottom: cmParaTwips(margens.inferior),
        left: cmParaTwips(margens.esquerda),
        header: cmParaTwips(pagina.cabecalho.distancia),
        footer: cmParaTwips(pagina.rodape.distancia),
    };
    const numero = local => numeracao.ativa && numeracao.posicao === local ? numeracao : null;
    const folhas = folhasPreliminares(perfil, dados, estiloAuxiliar);
    return [...folhas, corpo].map((children, indice) => {
        const primeiraSemNumero = indice === 0 && numeracao.ativa && !numeracao.primeiraPagina;
        const pageNumbers = numeracao.ativa ? {
            start: indice === 0 ? numeracao.inicio : undefined,
            formatType: NumberFormat.DECIMAL,
        } : undefined;
        return {
            properties: {
                type: indice === 0 ? undefined : SectionType.NEXT_PAGE,
                titlePage: primeiraSemNumero || undefined,
                page: { size, margin, pageNumbers },
            },
            headers: faixa(Header, pagina.cabecalho, dados.cabecalho, numero("cabecalho"),
                primeiraSemNumero, estiloAuxiliar.fonte),
            footers: faixa(Footer, pagina.rodape, dados.rodape, numero("rodape"),
                primeiraSemNumero, estiloAuxiliar.fonte),
            children,
        };
    });
}

function aplicarMargensEspelhadas(documento) {
    // A biblioteca expõe Settings, mas não oferece esta opção no construtor.
    // Inserir depois de displayBackgroundShape respeita a ordem de CT_Settings.
    const elementos = documento.Settings.root;
    const posicao = elementos.findIndex(elemento => elemento.rootKey === "w:displayBackgroundShape");
    elementos.splice(Math.max(1, posicao + 1), 0, new XmlComponent("w:mirrorMargins"));
}

module.exports = { criarSecoes, aplicarMargensEspelhadas };
