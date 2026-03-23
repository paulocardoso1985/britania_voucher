import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import Papa from 'papaparse';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1549519253';

const normalize = (str) => {
    if (!str) return '';
    return str.toString().replace(/[^\w\s]/gi, '').replace(/\s+/g, '').toLowerCase();
};

const imageCache = {}; // Cache de strings base64 (DataURL)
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
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                };
                img.onerror = () => reject(new Error('Falha load img HTML'));
                img.src = url;
            });
            imageCache[url] = dataUrl; // Salva o base64 para reaproveitar
        } catch (e) {
            console.warn(`[WARN] Erro ao carregar imagem ${url}:`, e);
            imageCache[url] = null;
        }
    }

    // Incorpora no documento atual usando o base64 cacheado
    if (imageCache[url]) {
        return await pdfDoc.embedPng(imageCache[url]).catch(e => null);
    }
    return null;
};

// Dicionários automáticos de conversão (pode adicionar mais siglas depois)
const AIRLINES = {
    'LH': 'Lufthansa',
    'UX': 'Air Europa',
    'IB': 'Iberia',
    'LA': 'LATAM Airlines',
    'BA': 'British',
    'LX': 'Swiss',
    'TP': 'TAP Air Portugal'
};

const AIRPORTS = {
    'GRU': 'Guarulhos/SP',
    'GIG': 'Rio de Janeiro/RJ',
    'FRA': 'Frankfurt/Alemanha',
    'MAD': 'Madrid/Espanha',
    'PMI': 'Palma de Mallorca/Espanha',
    'LIS': 'Lisboa/Portugal',
    'ZRH': 'Zurique/Suíça',
    'LHR': 'Londres/Reino Unido'
};

// Meses abreviados para conversão
const MESES_MAP = { 'jan': '01', 'fev': '02', 'mar': '03', 'abr': '04', 'mai': '05', 'jun': '06', 'jul': '07', 'ago': '08', 'set': '09', 'out': '10', 'nov': '11', 'dez': '12' };
const MESES_INV = { '01': 'jan', '02': 'fev', '03': 'mar', '04': 'abr', '05': 'mai', '06': 'jun', '07': 'jul', '08': 'ago', '09': 'set', '10': 'out', '11': 'nov', '12': 'dez' };

// Conversor de data "16-mai." para "16/05/2026"
const formatData = (strData, ano = 2025) => {
    if (!strData) return '';
    const partes = strData.replace('.', '').split('-');
    if (partes.length === 2) {
        const dia = partes[0].padStart(2, '0');
        const mes = MESES_MAP[partes[1].toLowerCase()] || '00';
        return `${dia}/${mes}/${ano}`;
    }
    return strData;
};

// Adiciona 1 dia a uma string de data, suportando múltiplos formatos:
// "16-mai" → "17-mai" | "16/05/2025" → "17/05/2025" | "2025-05-16" → "2025-05-17"
const addOneDay = (strData) => {
    if (!strData) return strData;
    const str = strData.toString().replace('.', '').trim();

    // Formato "16-mai" (dd-mmm)
    const partesDash = str.split('-');
    if (partesDash.length === 2 && isNaN(Number(partesDash[1]))) {
        const mesAbr = partesDash[1].toLowerCase();
        const mesNum = MESES_MAP[mesAbr];
        if (mesNum) {
            const dt = new Date(2025, parseInt(mesNum, 10) - 1, parseInt(partesDash[0], 10));
            dt.setDate(dt.getDate() + 1);
            const novoDia = dt.getDate().toString().padStart(2, '0');
            const novoMesAbr = MESES_INV[(dt.getMonth() + 1).toString().padStart(2, '0')] || mesAbr;
            return `${novoDia}-${novoMesAbr}`;
        }
    }

    // Formato "16/05/2025" (dd/mm/yyyy)
    const partesSlash = str.split('/');
    if (partesSlash.length === 3) {
        const [dia, mes, ano] = partesSlash.map(Number);
        const dt = new Date(ano, mes - 1, dia);
        dt.setDate(dt.getDate() + 1);
        return `${dt.getDate().toString().padStart(2, '0')}/${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getFullYear()}`;
    }

    // Formato ISO "2025-05-16" (yyyy-mm-dd)
    if (partesDash.length === 3 && partesDash[0].length === 4) {
        const dt = new Date(str);
        dt.setDate(dt.getDate() + 1);
        return dt.toISOString().split('T')[0];
    }

    return strData; // fallback: retorna sem alteração
};

// Converte "18h05" ou "18:05" em minutos totais para comparação
const parseToMinutes = (hrStr) => {
    if (!hrStr) return 0;
    const clean = hrStr.replace('h', ':');
    const [h, m] = clean.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
};

// Calcula a duração entre dois horários (ex: "18h05" → "10h50" = "16h45")
// Trata virada de dia: se chegada < saída, adiciona 24h
const calcDuration = (hrSaida, hrChegada) => {
    if (!hrSaida || !hrChegada) return '';
    const minSaida = parseToMinutes(hrSaida);
    const minChegada = parseToMinutes(hrChegada);
    let diff = minChegada - minSaida;
    if (diff < 0) diff += 1440; // virada de dia
    const horas = Math.floor(diff / 60);
    const mins = (diff % 60).toString().padStart(2, '0');
    return `${horas}h${mins}`;
};

export async function generateInternationalVoucherBytes(passengerData, csvData = null) {
    try {
        const { nome, passaporte, cpf } = passengerData;
        const passCpf = normalize(cpf);

        if (!passCpf) {
            console.warn('Este passageiro não possui CPF cadastrado no sistema.');
            return { pdfBytes: null, nome: nome || 'Voucher' };
        }

        let data = csvData;

        if (!data) {
            console.log('Baixando planilha online...');
            const csvResponse = await fetch(SHEET_CSV_URL);
            if (!csvResponse.ok) {
                throw new Error(`Erro ao acessar planilha do Google: ${csvResponse.status}`);
            }
            const csvText = await csvResponse.text();
            const parsed = Papa.parse(csvText, { header: false, skipEmptyLines: true });
            data = parsed.data;
        }

        if (data.length < 2) throw new Error('Planilha vazia ou sem dados válidos.');

        const headers = data[0].map(h => h ? h.toString().toUpperCase().trim() : '');

        const cpfIndex = headers.indexOf('CPF');
        const nomeIndex = headers.indexOf('NOME COMPLETO') || headers.indexOf('NOME') || 0;
        const passaporteIndex = headers.indexOf('NUMERO PASSAPORTE');

        if (cpfIndex === -1) {
            throw new Error('Coluna CPF não encontrada em Infos_Voucher_Inter.');
        }

        const passengerFlights = data.slice(1).filter(row => normalize(row[cpfIndex]) === passCpf);

        if (passengerFlights.length === 0) {
            throw new Error('Nenhum voo internacional encontrado para o CPF deste passageiro.');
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
        const logoBaseX = 90;      // Logo da cia aérea
        const logoBaseY = 370;     // Y base do logo
        const logoSize = 50;       // Tamanho do logo

        const ciaColX = 150.46;      // Coluna 1: nome e número do voo
        const baseCompanyY = 336.9;
        const baseFlightNoY = 361;

        const dateColX = 252.03;     // Coluna 2: data e rota de SAÍDA
        const baseDateY = 336.9;
        const baseRouteY = 350.9;
        const baseCityY = 364.9;

        // Ícone do aviãozinho (entre as colunas de saída e chegada)
        const planeIconX = 380;      // Posição X do ícone do avião
        const basePlaneY = 348;      // Y base do ícone do avião (centralizado entre as linhas)
        const planeIconSize = 22;    // Tamanho do ícone do avião

        // Coluna 3: data e rota de CHEGADA
        const arrivalColX = 440;     // Posição X da coluna de chegada
        const baseArrDateY = 336.9;  // Mesma linha da data de saída
        const baseArrRouteY = 350.9; // Linha do código do aeroporto
        const baseArrCityY = 364.9;  // Linha do nome da cidade

        // Coluna 4: duração do voo
        const durationColX = 610;    // Posição X da coluna de duração
        const baseDurLabelY = 333.9;
        const baseDurValY = 347.9;

        const connX = 330;
        const baseConnY = 381.7;

        const flightRow = passengerFlights[0]; // Pegamos a linha principal do passageiro
        const idOffset = 65; // Distância vertical entre o Trecho 1 e o Trecho 2

        // Função interna para desenhar um bloco completo de voo
        // sectionOffsetY: deslocamento vertical da seção inteira (IDA=0, VOLTA= deslocamento)
        const renderFlightBlock = async (vooRaw, origemCode, hrSaida, dataStr, offsetY, drawLogo = true, logoCenterOffsetY = 0, ciaOffsetExtra = 0, flightNoOffsetExtra = 0, destinoCode = '', hrChegada = '', duracaoVoo = '', sectionOffsetY = 0) => {
            if (!vooRaw) return;

            const ciaPrefix = vooRaw.trim().substring(0, 2).toUpperCase();
            const ciaName = AIRLINES[ciaPrefix] || ciaPrefix;
            const dataParsed = formatData(dataStr, 2025);
            const cityOrigem = AIRPORTS[origemCode] || origemCode;

            // ── Calcular a data de chegada ──
            let dataChegadaStr = dataStr;
            if (hrChegada && hrSaida) {
                if (parseToMinutes(hrChegada) < parseToMinutes(hrSaida)) {
                    dataChegadaStr = addOneDay(dataStr);
                }
            }
            const dataChegadaParsed = formatData(dataChegadaStr, 2025);
            const cityDestino = AIRPORTS[destinoCode] || destinoCode;

            // Logo da Cia Aérea
            if (ciaPrefix && drawLogo) {
                const logoImage = await embedCachedImage(pdfDoc, `/img/${ciaPrefix}.png`);
                if (logoImage) {
                    firstPage.drawImage(logoImage, {
                        x: logoBaseX,
                        y: height - (logoBaseY + logoCenterOffsetY + sectionOffsetY),
                        width: logoSize,
                        height: logoSize,
                    });
                }
            }

            // Coluna 1 – Cia Aérea e número do voo
            drawText(ciaName, ciaColX, height - (baseCompanyY + offsetY + ciaOffsetExtra + sectionOffsetY), 16, helveticaFont);
            drawText(vooRaw, ciaColX, height - (baseFlightNoY + offsetY + ciaOffsetExtra + flightNoOffsetExtra + sectionOffsetY), 16, helveticaFont);

            // Coluna 2 – Data e rota de SAÍDA
            drawText(dataParsed, dateColX, height - (baseDateY + offsetY + sectionOffsetY), 12, helveticaBold);
            drawText(`${origemCode} - ${hrSaida}`, dateColX, height - (baseRouteY + offsetY + sectionOffsetY), 12, helveticaFont);
            drawText(cityOrigem, dateColX, height - (baseCityY + offsetY + sectionOffsetY), 12, helveticaFont);

            // Ícone do Avião
            const planeImage = await embedCachedImage(pdfDoc, '/img/Aviaozinho.png');
            if (planeImage) {
                firstPage.drawImage(planeImage, {
                    x: planeIconX,
                    y: height - (basePlaneY + offsetY + sectionOffsetY),
                    width: planeIconSize,
                    height: planeIconSize,
                });
            } else {
                drawText('✈', planeIconX + 2, height - (basePlaneY + offsetY + sectionOffsetY - 3), 18, helveticaFont);
            }

            // Coluna 3 – Data e rota de CHEGADA
            if (destinoCode) {
                drawText(dataChegadaParsed, arrivalColX, height - (baseArrDateY + offsetY + sectionOffsetY), 12, helveticaBold);
                const hrChegadaRoute = hrChegada ? `${destinoCode} - ${hrChegada}` : destinoCode;
                drawText(hrChegadaRoute, arrivalColX, height - (baseArrRouteY + offsetY + sectionOffsetY), 12, helveticaFont);
                drawText(cityDestino, arrivalColX, height - (baseArrCityY + offsetY + sectionOffsetY), 12, helveticaFont);
            }

            // Coluna 4 – Duração do voo
            if (duracaoVoo) {
                drawText('Duração do voo', durationColX, height - (baseDurLabelY + offsetY + sectionOffsetY), 10, helveticaBold);
                drawText(duracaoVoo, durationColX, height - (baseDurValY + offsetY + sectionOffsetY), 12, helveticaFont);
            }
        };

        const tempoConexaoIda = flightRow[12];
        const vooConexaoIda = flightRow[14]; // Coluna O (14) - Voodaconexão
        const temConexao = vooConexaoIda && vooConexaoIda.trim() !== '';

        // --- Mapeamento IDA ---
        const hrSaidaTrecho1 = flightRow[9] || '';
        const hrChegadaTrecho1 = flightRow[10] || '';
        const destinoTrecho1 = flightRow[11] || '';
        const dataSaidaTrecho1 = flightRow[6] || '';

        // --- Cálculo de Conexão Longa Ida (> 24h) ---
        let dataChegadaTrecho1 = dataSaidaTrecho1;
        if (hrSaidaTrecho1 && hrChegadaTrecho1 && parseToMinutes(hrChegadaTrecho1) < parseToMinutes(hrSaidaTrecho1)) {
            dataChegadaTrecho1 = addOneDay(dataSaidaTrecho1);
        }

        let tempoConexaoIdaFinal = tempoConexaoIda;

        // Se a planilha deu tempo em formato 71:45:00, converte para 71h45
        if (tempoConexaoIdaFinal && tempoConexaoIdaFinal.includes(':')) {
            const parts = tempoConexaoIdaFinal.split(':');
            if (parts.length >= 2) {
                tempoConexaoIdaFinal = `${parts[0].padStart(2, '0')}h${parts[1].padStart(2, '0')}`;
            }
        }

        // --- Variáveis do Trecho 2 da Ida ---
        let dataSaidaTrecho2 = flightRow[13] || dataSaidaTrecho1;
        if (!flightRow[13] && hrChegadaTrecho1 && hrSaidaTrecho1) {
            if (parseToMinutes(hrChegadaTrecho1) < parseToMinutes(hrSaidaTrecho1)) {
                dataSaidaTrecho2 = addOneDay(dataSaidaTrecho1);
            }
        }

        const hrSaidaTrecho2 = flightRow[15] || '';
        const hrChegadaTrecho2 = flightRow[16] || '';
        const destinoTrecho2 = flightRow[17] || '';

        const duracao1 = calcDuration(hrSaidaTrecho1, hrChegadaTrecho1);
        const duracao2 = calcDuration(hrSaidaTrecho2, hrChegadaTrecho2);

        // 1. RENDERIZA TRECHO 1 DA IDA
        const logoOffset = temConexao ? idOffset / 2 : 0;
        await renderFlightBlock(
            flightRow[7] || '',      // vooRaw
            flightRow[8] || '',      // origemCode
            hrSaidaTrecho1,          // hrSaida
            dataSaidaTrecho1,        // dataStr (saída)
            0,                       // offsetY
            true,                    // drawLogo
            logoOffset,              // logoCenterOffsetY
            3,                       // ciaOffsetExtra
            0,                       // flightNoOffsetExtra
            destinoTrecho1,          // destinoCode → chegada do trecho 1
            hrChegadaTrecho1,        // hrChegada → para calcular virada de dia
            duracao1                 // duracaoVoo
        );

        // 2. VERIFICA SE TEM CONEXÃO E RENDERIZA O TRECHO 2 DA IDA
        if (temConexao) {
            const connStr = tempoConexaoIdaFinal ? `Tempo de Conexão: ${tempoConexaoIdaFinal}` : 'Conexão';
            drawText(connStr, connX, height - baseConnY, 10, helveticaBold);

            await renderFlightBlock(
                vooConexaoIda,           // vooRaw
                destinoTrecho1,          // origemCode (airport de conexão)
                hrSaidaTrecho2,          // hrSaida
                dataSaidaTrecho2,        // dataStr → já calculada (pode ser dia seguinte)
                idOffset,                // offsetY
                false,                   // drawLogo (logo compartilhado com trecho 1)
                0,                       // logoCenterOffsetY
                0,                       // ciaOffsetExtra
                5,                       // flightNoOffsetExtra
                destinoTrecho2,          // destinoCode → chegada do trecho 2
                hrChegadaTrecho2,        // hrChegada
                duracao2                 // duracaoVoo
            );
        }

        // ==========================================================
        // BLOCO VOLTA
        // Mapeamento real: 
        // [17] data | [18] voo1 | [19] origem | [20] embarque | [21] desembarque
        // [22] conexão | [23] tempo conexao | [24] voo conexao | [25] embarque 
        // [26] destino final | [27] chegada final
        // ==========================================================
        const voltaSectionOffset = 490 - baseCompanyY; // y=450 para primeira linha

        const hrSaidaVolta1 = flightRow[21] || '';
        const hrChegadaVolta1 = flightRow[22] || '';
        const destinoVolta1 = flightRow[23] || ''; // aeroporto de conexao
        const dataSaidaVolta = flightRow[18] || '';

        // Data do Trecho 2 da Volta: usa a nova coluna [25], fallback automático
        let dataSaidaVolta2 = flightRow[25] || dataSaidaVolta;
        if (!flightRow[25] && hrChegadaVolta1 && hrSaidaVolta1) {
            if (parseToMinutes(hrChegadaVolta1) < parseToMinutes(hrSaidaVolta1)) {
                dataSaidaVolta2 = addOneDay(dataSaidaVolta);
            }
        }

        const vooConexaoVolta = flightRow[26] || '';
        const hrSaidaVolta2 = flightRow[27] || '';
        const destinoVolta2 = flightRow[28] || '';
        const hrChegadaVolta2 = flightRow[29] || '';

        const duracaoVolta1 = calcDuration(hrSaidaVolta1, hrChegadaVolta1);
        const duracaoVolta2 = calcDuration(hrSaidaVolta2, hrChegadaVolta2);

        // --- Recálculo de Conexão Longa (> 24h) ---
        let tempoConexaoVolta = flightRow[24] || '';

        // Se a planilha retornou tempo em formato 71:45:00, converte para 71h45
        if (tempoConexaoVolta.includes(':')) {
            const parts = tempoConexaoVolta.split(':');
            if (parts.length >= 2) {
                tempoConexaoVolta = `${parts[0].padStart(2, '0')}h${parts[1].padStart(2, '0')}`;
            }
        }

        const temConexaoVolta = destinoVolta1 && destinoVolta1.trim() !== '';
        const logoOffsetVolta = temConexaoVolta ? idOffset / 2 : 0;

        // 3. RENDERIZA TRECHO 1 DA VOLTA
        await renderFlightBlock(
            flightRow[19] || '',   // vooRaw -> Voo1Volta
            flightRow[20] || '',   // origemCode -> Aeroporto Volta 1
            hrSaidaVolta1,         // hrSaida
            dataSaidaVolta,        // dataStr
            0,                     // offsetY
            true,                  // drawLogo
            logoOffsetVolta,       // logoCenterOffsetY
            3,                     // ciaOffsetExtra
            0,                     // flightNoOffsetExtra
            destinoVolta1,         // destinoCode
            hrChegadaVolta1,       // hrChegada
            duracaoVolta1,         // duracaoVoo
            voltaSectionOffset     // sectionOffsetY
        );

        // 4. VERIFICA CONEXÃO DA VOLTA E RENDERIZA TRECHO 2
        if (temConexaoVolta) {
            const connStrVolta = tempoConexaoVolta ? `Tempo de Conexão: ${tempoConexaoVolta}` : 'Conexão';
            drawText(connStrVolta, connX, height - (baseConnY + voltaSectionOffset), 10, helveticaBold);

            await renderFlightBlock(
                vooConexaoVolta,       // vooRaw
                destinoVolta1,         // origemCode (aeroporto conexão)
                hrSaidaVolta2,         // hrSaida
                dataSaidaVolta2,       // dataStr (pode ser dia seguinte)
                idOffset,              // offsetY
                false,                 // drawLogo
                0,                     // logoCenterOffsetY
                0,                     // ciaOffsetExtra
                5,                     // flightNoOffsetExtra
                destinoVolta2,         // destinoCode
                hrChegadaVolta2,       // hrChegada
                duracaoVolta2,         // duracaoVoo
                voltaSectionOffset     // sectionOffsetY
            );
        }

        // Somente retorna o pdfBytes para que o front compacte em um ZIP se quiser
        const pdfBytes = await pdfDoc.save();
        return { pdfBytes, nome: sheetName || nome };
    } catch (error) {
        console.error('Erro na geração do voucher bytes:', error);
        throw error;
    }
}

// Suporte e retrocompatibilidade para o botão individual (Baixa 1 arquivo no click)
export async function generateInternationalVoucher(passengerData) {
    try {
        const { pdfBytes, nome } = await generateInternationalVoucherBytes(passengerData);
        if (!pdfBytes) return false;

        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `Voucher_${normalize(nome || passengerData.nome)}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return true;
    } catch (error) {
        alert(`Erro ao gerar o voucher do sistema: ${error.message}`);
        return false;
    }
}
