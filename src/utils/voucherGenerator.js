import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import Papa from 'papaparse';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1549519253';

const normalize = (str) => {
    if (!str) return '';
    return str.toString().replace(/[^\w\s]/gi, '').replace(/\s+/g, '').toLowerCase();
};

const imageCache = {};
const embedCachedImage = async (pdfDoc, url) => {
    if (!imageCache[url]) {
        try {
            const dataUrl = await new Promise((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = 'Anonymous';
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    // Sem fillRect branco: preserva transparência do PNG
                    // O canvas re-codifica o PNG limpando chunks incompatíveis que causam Erro 18 no Acrobat
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                };
                img.onerror = () => reject(new Error('Falha load img HTML'));
                img.src = url;
            });
            imageCache[url] = await pdfDoc.embedPng(dataUrl).catch(e => null);
        } catch (e) {
            console.warn(`[WARN] Erro ao carregar imagem ${url}:`, e);
            imageCache[url] = null;
        }
    }
    return imageCache[url];
};

// Dicionários automáticos de conversão (pode adicionar mais siglas depois)
const AIRLINES = {
    'LH': 'Lufthansa',
    'UX': 'Air Europa',
    'IB': 'Iberia',
    'LA': 'LATAM Airlines',
    'BA': 'British Airways',
    'LX': 'Swiss',
    'TP': 'TAP Air Portugal'
};

const AIRPORTS = {
    'GRU': 'Guarulhos/SP',
    'FRA': 'Frankfurt/Alemanha',
    'MAD': 'Madrid/Espanha',
    'PMI': 'Palma de Mallorca/Espanha',
    'LIS': 'Lisboa/Portugal',
    'ZRH': 'Zurique/Suíça',
    'LHR': 'Londres/Reino Unido'
};

// Conversor de data "16-mai." para "16/05/2026"
const formatData = (strData) => {
    if (!strData) return '';
    const meses = { 'jan': '01', 'fev': '02', 'mar': '03', 'abr': '04', 'mai': '05', 'jun': '06', 'jul': '07', 'ago': '08', 'set': '09', 'out': '10', 'nov': '11', 'dez': '12' };
    const partes = strData.replace('.', '').split('-');
    if (partes.length === 2) {
        const dia = partes[0].padStart(2, '0');
        const mes = meses[partes[1].toLowerCase()] || '00';
        return `${dia}/${mes}/2026`;
    }
    return strData;
};

export async function generateInternationalVoucher(passengerData) {
    try {
        const { nome, passaporte, cpf } = passengerData;
        const passCpf = normalize(cpf);

        if (!passCpf) {
            alert('Este passageiro não possui CPF cadastrado no sistema.');
            return false;
        }

        console.log('Baixando planilha online...');
        const csvResponse = await fetch(SHEET_CSV_URL);
        if (!csvResponse.ok) {
            throw new Error(`Erro ao acessar planilha do Google: ${csvResponse.status}`);
        }
        const csvText = await csvResponse.text();

        // Transformamos a resposta em Array raw para pular quebras se houver header duplicado
        const { data } = Papa.parse(csvText, { header: false, skipEmptyLines: true });
        if (data.length < 2) throw new Error('Planilha vazia ou sem dados válidos.');

        const headers = data[0].map(h => h ? h.toString().toUpperCase().trim() : '');

        const cpfIndex = headers.indexOf('CPF');
        const nomeIndex = headers.indexOf('NOME COMPLETO') || headers.indexOf('NOME') || 0;
        const passaporteIndex = headers.indexOf('NUMERO PASSAPORTE');

        if (cpfIndex === -1) {
            alert('Coluna CPF não encontrada na planilha de voos.');
            return false;
        }

        const passengerFlights = data.slice(1).filter(row => normalize(row[cpfIndex]) === passCpf);

        if (passengerFlights.length === 0) {
            alert('Nenhum voo internacional encontrado na aba Infos_Voucher_Inter para o CPF deste passageiro.');
            return false;
        }

        const templateResponse = await fetch('/Template_Voucher_Britania_Internacional.pdf');
        if (!templateResponse.ok) throw new Error('Template PDF não encontrado na pasta public.');
        const existingPdfBytes = await templateResponse.arrayBuffer();

        const pdfDoc = await PDFDocument.load(existingPdfBytes);

        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        const pages = pdfDoc.getPages();
        const firstPage = pages[0];
        const { height } = firstPage.getSize();

        const drawText = (text, x, y, size = 12, font = helveticaFont, colorX = rgb(0, 0, 0)) => {
            firstPage.drawText(text || '', { x, y, size, font, color: colorX });
        };

        // --- CABEÇALHO DO PASSAGEIRO ---
        const passengerRow = passengerFlights[0];
        const sheetName = nomeIndex !== -1 ? passengerRow[nomeIndex] : nome;
        const sheetPassport = passaporteIndex !== -1 ? passengerRow[passaporteIndex] : passaporte;

        // Subindo o cabeçalho p/ escapar da nova borda laranja da arte base
        const headerY = height - 187; // Subido mais 3px (total 8px)
        const valY = headerY - 24; // Aumentado um pouco o espaço devido à fonte 16

        const col1X = 60;
        const col2X = 350;
        const col3X = 640;

        drawText('Passageiro', col1X, headerY, 16, helveticaBold);
        drawText('Documento', col2X, headerY, 16, helveticaBold);
        drawText('Passaporte', col3X, headerY, 16, helveticaBold);

        drawText(sheetName || nome, col1X, valY, 15, helveticaFont);
        drawText(cpf, col2X, valY, 15, helveticaFont);
        drawText(sheetPassport || passaporte, col3X, valY, 15, helveticaFont);

        // --- BLOCO DO VOO PRINCIPAL (IDA) ---

        // Posições base extraídas do grid Illustrator (Sistema Top-Down para PDF Bottom-Up)
        const logoBaseX = 90;      // Movido mais 5px para a esquerda
        const logoBaseY = 370;     // Subiu o logo em 5px na página
        const logoSize = 50;       // Diminuído para 50pt

        const ciaColX = 150.46;      // Arrastado mais 15px para a esquerda
        const baseCompanyY = 336.9;
        const baseFlightNoY = 361;   // Espaçamento um pouco maior entre o nome da cia e o nº do voo

        const dateColX = 252.03;     // Arrastado mais 15px para a esquerda
        const baseDateY = 336.9;     // Mesma linha que baseCompanyY
        const baseRouteY = 350.9;    // Espaçamento entrelinhas menor (336.9 + 14)
        const baseCityY = 364.9;     // Espaçamento entrelinhas menor (350.9 + 14)

        const connX = 311.21;        // Deslocado mais 15px para a direita
        const baseConnY = 381.7; // Baixado em 5px

        const flightRow = passengerFlights[0]; // Pegamos a linha principal do passageiro
        const idOffset = 65; // Distância vertical entre o Trecho 1 e o Trecho 2

        // Função interna para desenhar um bloco completo de voo
        const renderFlightBlock = async (vooRaw, origemCode, hrSaida, dataStr, offsetY, drawLogo = true, logoCenterOffsetY = 0, ciaOffsetExtra = 0, flightNoOffsetExtra = 0) => {
            if (!vooRaw) return;

            const ciaPrefix = vooRaw.trim().substring(0, 2).toUpperCase();
            const ciaName = AIRLINES[ciaPrefix] || ciaPrefix;
            const dataParsed = formatData(dataStr);
            const cityOrigem = AIRPORTS[origemCode] || origemCode;

            // Desenho do Logo Convertido (Apenas se drawLogo for true)
            if (ciaPrefix && drawLogo) {
                const logoImage = await embedCachedImage(pdfDoc, `/img/${ciaPrefix}.png`);
                if (logoImage) {
                    firstPage.drawImage(logoImage, {
                        x: logoBaseX,
                        y: height - (logoBaseY + logoCenterOffsetY),
                        width: logoSize,
                        height: logoSize,
                    });
                } else {
                    console.warn(`[WARN] Logo não encontrado p/ sigla: ${ciaPrefix}.png`);
                }
            }

            // Coluna 1 da Cia Aérea
            drawText(ciaName, ciaColX, height - (baseCompanyY + offsetY + ciaOffsetExtra), 16, helveticaFont);
            drawText(vooRaw, ciaColX, height - (baseFlightNoY + offsetY + ciaOffsetExtra + flightNoOffsetExtra), 16, helveticaFont);

            // Coluna 2 da Data e Rota
            drawText(dataParsed, dateColX, height - (baseDateY + offsetY), 12, helveticaBold);
            const hrRoute = `${origemCode} - ${hrSaida}`;
            drawText(hrRoute, dateColX, height - (baseRouteY + offsetY), 12, helveticaFont);
            drawText(cityOrigem, dateColX, height - (baseCityY + offsetY), 12, helveticaFont);
        };

        const tempoConexaoIda = flightRow[12]; // Coluna M (12)
        const vooConexaoIda = flightRow[13]; // Coluna N (13)
        const temConexao = vooConexaoIda && vooConexaoIda.trim() !== '';

        // 1. RENDERIZA TRECHO 1 DA IDA
        // Voo Ida: [7], Origem: [8], Embarque: [9], Data Saída: [6]
        const logoOffset = temConexao ? idOffset / 2 : 0; // Centraliza verticalmente se houver dois voos
        await renderFlightBlock(flightRow[7] || '', flightRow[8] || '', flightRow[9] || '', flightRow[6] || '', 0, true, logoOffset, 3);

        // 2. VERIFICA SE TEM CONEXÃO E RENDERIZA O TRECHO 2 DA IDA
        if (temConexao) {
            // Renderiza texto "Tempo de Conexão: XXhXX"
            const connStr = tempoConexaoIda ? `Tempo de Conexão: ${tempoConexaoIda}` : 'Conexão';
            drawText(connStr, connX, height - baseConnY, 12, helveticaBold);

            // Trecho 2: Voo[13], Origem (que é o local onde conectou)[11], Embarque[14], Data[6 por enquanto]
            await renderFlightBlock(vooConexaoIda, flightRow[11] || '', flightRow[14] || '', flightRow[6] || '', idOffset, false, 0, 0, 5);
        }

        // Processamento e forçar download local para o Browser  
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `Voucher_${normalize(nome)}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return true;
    } catch (error) {
        console.error('Erro na geração do voucher:', error);
        alert(`Erro ao gerar o voucher do sistema central: ${error.message}`);
        throw error;
    }
}
