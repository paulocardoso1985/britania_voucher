import Papa from 'papaparse';

export const UF_COORDS = {
    'AC': [-9.02, -70.52], 'AL': [-9.57, -36.78], 'AP': [1.41, -51.77], 'AM': [-3.41, -65.05],
    'BA': [-12.97, -38.51], 'CE': [-3.71, -38.54], 'DF': [-15.78, -47.93], 'ES': [-19.19, -40.34],
    'GO': [-16.68, -49.25], 'MA': [-2.55, -44.30], 'MT': [-12.64, -55.42], 'MS': [-20.44, -54.64],
    'MG': [-18.51, -44.55], 'PA': [-1.45, -48.50], 'PB': [-7.11, -34.86], 'PR': [-25.25, -52.02],
    'PE': [-8.05, -34.88], 'PI': [-5.09, -42.80], 'RJ': [-22.90, -43.17], 'RN': [-5.79, -35.20],
    'RS': [-30.03, -51.21], 'RO': [-8.76, -63.90], 'RR': [2.82, -60.67], 'SC': [-27.24, -50.21],
    'SP': [-23.55, -46.63], 'SE': [-10.91, -37.07], 'TO': [-10.16, -48.33]
};

export const CITY_COORDS = {
    'ARAGUAÍNA': [-7.1892, -48.2078],
    'ARAXÁ': [-19.5933, -46.9405],
    'BELÉM': [-1.4558, -48.4902],
    'BELO HORIZONTE': [-19.9167, -43.9345],
    'BLUMENAU': [-26.9187, -49.0660],
    'BRASÍLIA': [-15.7801, -47.9292],
    'BRUSQUE': [-27.0969, -48.9104],
    'CAPÃO DA CANOA': [-29.7588, -50.0476],
    'CAXIAS DO SUL': [-29.1678, -51.1794],
    'CERRO LARGO': [-28.1469, -54.7380],
    'CHAPECÓ': [-27.1005, -52.6152],
    'COLOMBO': [-25.2917, -49.2242],
    'CURITIBA': [-25.4290, -49.2671],
    'CURITIBANOS': [-27.2828, -50.5842],
    'DOURADINA': [-23.3746, -53.2925],
    'ELDORADO DO SUL': [-30.0837, -51.6095],
    'FLORIANÓPOLIS': [-27.5954, -48.5480],
    'FORTALEZA': [-3.7172, -38.5434],
    'GOIÂNIA': [-16.6869, -49.2648],
    'GUABIRUBA': [-27.0847, -48.9819],
    'GURUPI': [-11.7292, -49.0686],
    'IMPERATRIZ': [-5.5264, -47.4917],
    'ITAPEMA': [-27.0864, -48.6117],
    'JAGUARIÚNA': [-22.7056, -46.9858],
    'JOÃO PESSOA': [-7.1150, -34.8631],
    'JOINVILLE': [-26.3045, -48.8456],
    'LAJEADO': [-29.4673, -51.9611],
    'LONDRINA': [-23.3106, -51.1628],
    'PASSO FUNDO': [-28.2628, -52.4067],
    'PORTO ALEGRE': [-30.0346, -51.2177],
    'PRAIA GRANDE': [-24.0051, -46.4024],
    'RIBEIRÃO PRETO': [-21.1775, -47.8103],
    'RIO DE JANEIRO': [-22.9068, -43.1729],
    'SALVADOR': [-12.9711, -38.5108],
    'SÃO LUÍS': [-2.5307, -44.3068],
    'SÃO PAULO': [-23.5505, -46.6333],
    'TERESINA': [-5.0892, -42.8019],
    'UBERLÂNDIA': [-19.0233, -48.3348],
    'VARGINHA': [-21.5514, -45.4303],
    'VILA VELHA': [-20.3297, -40.2925],
    'VITÓRIA': [-20.3194, -40.3378]
};

export const getCoords = (city, uf) => {
    if (city) {
        const cleanCity = city.toUpperCase().trim();
        if (CITY_COORDS[cleanCity]) return CITY_COORDS[cleanCity];
    }
    return UF_COORDS[uf] || [-15, -47];
};

const SHEET_URLS = {
    RSVP_FORM: 'https://docs.google.com/spreadsheets/d/1Uf46QA2Y99g-42AiLF9UYbckvlCd8VGPKQUQjAsqk-E/export?format=csv&gid=527162191',
    MESSAGING: 'https://docs.google.com/spreadsheets/d/1ZcCJqyj5tWRxg0Svg1S8r35tB4TlN_kcHmg6NKb_uTY/export?format=csv&gid=1641925861',
    REPORT: 'https://docs.google.com/spreadsheets/d/13UBZFb4m0iKSbqLzNC_c4h0qBanp4cLcxT7VfT2i_X4/export?format=csv&gid=1769707754',
    MANAGEMENT_DAY: 'https://docs.google.com/spreadsheets/d/1EMHdiwbvUSyolM5xoSyGB2GVADl_XY2Aikn78Ow5OZ4/export?format=csv&gid=2138614085',
    MANAGEMENT_CHECKLIST: 'https://docs.google.com/spreadsheets/d/1EMHdiwbvUSyolM5xoSyGB2GVADl_XY2Aikn78Ow5OZ4/export?format=csv&gid=1313693200',
    USERS_CREDENTIALS: 'https://docs.google.com/spreadsheets/d/1alRRx6YlcVKL1qk3UewXvn_AwFH9ddnFOKpy7t9eXeE/export?format=csv&gid=0'
};

export const fetchData = async () => {
    try {
        const [rsvpRes, messagingRes, reportRes] = await Promise.all([
            fetch(SHEET_URLS.RSVP_FORM),
            fetch(SHEET_URLS.MESSAGING),
            fetch(SHEET_URLS.REPORT)
        ]);

        const [rsvpCsv, messagingCsv, reportCsv] = await Promise.all([
            rsvpRes.text(),
            messagingRes.text(),
            reportRes.text()
        ]);

        // Parse with header:false to avoid "duplicate header" warnings
        const rsvpResult = Papa.parse(rsvpCsv, { header: false, skipEmptyLines: true });
        const rsvpRows = rsvpResult.data;
        const rsvpHeaders = rsvpRows[0] || [];
        const rsvpData = rsvpRows.slice(1).map(row => {
            const obj = {};
            rsvpHeaders.forEach((h, i) => { if (h) obj[h] = row[i]; });
            return obj;
        });

        const reportDataChunks = reportCsv.split('\n\n');
        const lastChunk = reportDataChunks[reportDataChunks.length - 1];
        const reportResult = Papa.parse(lastChunk, { header: false, skipEmptyLines: true });
        const reportRawRows = reportResult.data;
        const reportHeaders = reportRawRows[0] || [];
        const reportRows = reportRawRows.slice(1).map(row => {
            const obj = {};
            reportHeaders.forEach((h, i) => { if (h) obj[h] = row[i]; });
            return obj;
        });

        const cityToUfMapping = {};
        reportRows.forEach(row => {
            if (row.Cidade && row.UF) {
                cityToUfMapping[row.Cidade.toUpperCase().trim()] = row.UF.toUpperCase().trim();
            }
        });

        const simplifyTour = (rawTour) => {
            if (!rawTour) return 'Pendente';
            const lower = String(rawTour).toLowerCase().trim();
            if (lower.includes('city tour')) return 'City Tour';
            if (lower.includes('cavernas drach')) return 'Cavernas Drach';
            if (lower.includes('tarde livre')) return 'Tarde Livre';
            if (lower === 'sim' || lower === 'não' || lower === 'nao') return 'Pendente';
            return rawTour;
        };

        const getVal = (row, partialKey) => {
            // First try exact or very close match
            const exactKey = Object.keys(row).find(k => k === partialKey);
            if (exactKey) return row[exactKey];

            // Then try partial match, but ignore short keys or common words if they might collide
            const entry = Object.entries(row).find(([k]) => {
                const key = k.toLowerCase();
                const part = partialKey.toLowerCase();
                return key.includes(part);
            });
            return entry ? entry[1] : '';
        };

        const getAllergies = (row, columns) => {
            const results = [];
            columns.forEach(col => {
                const val = (getVal(row, col) || '').trim();
                const lower = val.toLowerCase();
                // Ignore empty or common negative responses
                if (val &&
                    lower !== 'não' &&
                    lower !== 'nao' &&
                    lower !== 'n' &&
                    lower !== 'n/a' &&
                    lower !== 'não possuo' &&
                    lower !== 'none' &&
                    lower !== 'não.' &&
                    lower !== '-'
                ) {
                    results.push(val);
                }
            });
            return results;
        };

        const participants = [];
        let titularesCount = 0;
        let acompanhantesCount = 0;

        rsvpData.forEach(row => {
            const rawCityVal = (getVal(row, 'Cidade de Origem') || '').trim();
            const parts = rawCityVal.split(/[\/\-]/).map(p => p.trim());
            let cityName = parts[0] || 'Desconhecida';
            let uf = '';

            // 1. Dynamic check from Report Sheet (Primary Source of Truth)
            const cleanCityName = cityName.toUpperCase();
            if (cityToUfMapping[cleanCityName]) {
                uf = cityToUfMapping[cleanCityName];
            }

            // 2. Check for explicit UF in the city field (e.g. "Curitiba - PR")
            if (!uf && parts.length > 1) {
                const possibleUF = parts[parts.length - 1].toUpperCase();
                if (UF_COORDS[possibleUF]) uf = possibleUF;
            }

            // 3. Fallback extraction logic
            if (!uf) {
                const ufMatch = rawCityVal.match(/[\s\-\/]([A-Za-z]{2})$/);
                if (ufMatch) {
                    const possibleUF = ufMatch[1].toUpperCase();
                    if (UF_COORDS[possibleUF]) {
                        uf = possibleUF;
                        cityName = rawCityVal.substring(0, ufMatch.index).trim();
                    }
                }
            }

            // 2. Busca em outras colunas prováveis (UF, Estado, etc)
            if (!uf) {
                const possibleUF = (getVal(row, 'UF') || getVal(row, 'Estado') || '').trim().toUpperCase();
                if (UF_COORDS[possibleUF]) uf = possibleUF;
            }

            // 3. Mapeamento inteligente para cidades comuns (Se UF ainda vazio)
            if (!uf) {
                const cityLower = cityName.toLowerCase();
                if (cityLower.includes('são paulo')) uf = 'SP';
                else if (cityLower.includes('porto alegre')) uf = 'RS';
                else if (cityLower.includes('passo fundo')) uf = 'RS';
                else if (cityLower.includes('curitibanos')) uf = 'SC';
                else if (cityLower.includes('curitiba')) uf = 'PR';
                else if (cityLower.includes('joinville')) uf = 'SC';
                else if (cityLower.includes('florianópolis')) uf = 'SC';
                else if (cityLower.includes('blumenau')) uf = 'SC';
                else if (cityLower.includes('rio de janeiro')) uf = 'RJ';
                else if (cityLower.includes('belo horizonte')) uf = 'MG';
                else if (cityLower.includes('brasília')) uf = 'DF';
                else if (cityLower.includes('goiânia')) uf = 'GO';
                else if (cityLower.includes('salvador')) uf = 'BA';
                else if (cityLower.includes('recife')) uf = 'PE';
                else if (cityLower.includes('fortaleza')) uf = 'CE';
                else if (cityLower.includes('manaus')) uf = 'AM';
                else if (cityLower.includes('belém')) uf = 'PA';
                else if (cityLower.includes('praia grande')) uf = 'SP';
                else if (cityLower.includes('brusque')) uf = 'SC';
                else if (cityLower.includes('guabiruba')) uf = 'SC';
                else if (cityLower.includes('itapema')) uf = 'SC';
                else if (cityLower.includes('chapecó') || cityLower.includes('chapeco')) uf = 'SC';
                else if (cityLower.includes('colombo')) uf = 'PR';
                else if (cityLower.includes('araguaína')) uf = 'TO';
                else if (cityLower.includes('araxá')) uf = 'MG';
                else if (cityLower.includes('uberlândia')) uf = 'MG';
                else if (cityLower.includes('varginha')) uf = 'MG';
                else if (cityLower.includes('vitória') || cityLower.includes('vitoria')) uf = 'ES';
                else if (cityLower.includes('vila velha')) uf = 'ES';
                else if (cityLower.includes('teresina')) uf = 'PI';
                else if (cityLower.includes('são luís')) uf = 'MA';
                else if (cityLower.includes('imperatriz')) uf = 'MA';
                else if (cityLower.includes('joão pessoa')) uf = 'PB';
                else if (cityLower.includes('jaguariúna')) uf = 'SP';
                else if (cityLower.includes('ribeirão preto')) uf = 'SP';
                else if (cityLower.includes('londrina')) uf = 'PR';
                else if (cityLower.includes('douradina')) uf = 'PR';
                else if (cityLower.includes('caxias do sul')) uf = 'RS';
                else if (cityLower.includes('capão da canoa')) uf = 'RS';
                else if (cityLower.includes('cerro largo')) uf = 'RS';
                else if (cityLower.includes('eldorado do sul')) uf = 'RS';
                else if (cityLower.includes('lajeado')) uf = 'RS';
                else if (cityLower.includes('gurupi')) uf = 'TO';
            }

            // 4. Último recurso: Busca em TODAS as células da linha por algo que pareça um UF
            if (!uf) {
                for (let val of Object.values(row)) {
                    const cleanVal = String(val).trim().toUpperCase();
                    if (cleanVal.length === 2 && UF_COORDS[cleanVal]) {
                        uf = cleanVal;
                        break;
                    }
                }
            }

            // Fallback final
            if (!uf) uf = 'PR';

            const findPassportPhoto = (row, isAcomp = false) => {
                // Specific names provided by user
                const patterns = isAcomp
                    ? ['Envie uma foto do passaporte do acompanhante', 'Foto do passaporte do acompanhante', 'Imagem do acompanhante', 'Anexo do Passaporte do acompanhante']
                    : ['Envie uma foto do seu passaporte', 'Foto do Passaporte', 'Cópia do Passaporte', 'Imagem do Passaporte', 'Anexo do Passaporte', 'Link do Passaporte'];

                for (const p of patterns) {
                    const val = getVal(row, p);
                    if (val && val.startsWith('http')) return val;
                }

                // Fallback: search any column that has "Passaporte" and "http"
                const searchKeyword = isAcomp ? 'acompanhante' : '';
                const entries = Object.entries(row);
                for (const [k, v] of entries) {
                    const keyLower = k.toLowerCase();
                    const valStr = String(v).trim();
                    if (keyLower.includes('passaporte') &&
                        (searchKeyword ? keyLower.includes(searchKeyword) : !keyLower.includes('acompanhante')) &&
                        valStr.startsWith('http')) {
                        return valStr;
                    }
                }
                return null;
            };

            const titular = {
                id: `T-${getVal(row, 'CPF') || Math.random()}`,
                type: 'Titular',
                name: getVal(row, 'Nome Completo:') || row['Nome Completo:'],
                email: getVal(row, 'E-Mail'),
                phone: getVal(row, 'Telefone'),
                cpf: getVal(row, 'CPF') || 'Não informado',
                passport: getVal(row, 'Número do Passaporte: ') || getVal(row, 'Número do Passaporte') || getVal(row, 'seu Passaporte'),
                passportPhoto: findPassportPhoto(row, false),
                city: cityName,
                uf: uf,
                airport: getVal(row, 'Aeroporto'),
                tour: simplifyTour(getVal(row, 'Qual o seu roteiro') || getVal(row, 'sua experiência') || getVal(row, 'Mallorca!')),
                allergies: getAllergies(row, [
                    'Possui alguma alergia alimentar',
                    'Possui alguma restrição alimentar',
                    'Possui alguma condição médica',
                    'Necessita de assistência de mobilidade',
                    'Se sim, qual?' // Relacionado a mobilidade
                ]),
                emergency: {
                    name: getVal(row, 'Nome do seu contato de emergência'),
                    phone: getVal(row, 'Telefone (com DDD) do contato de emergência')
                }
            };

            if (titular.name) {
                participants.push(titular);
                titularesCount++;
            }

            const possuiAcomp = getVal(row, 'Possui acompanhante?');
            if (possuiAcomp === 'Sim') {
                const acompName = getVal(row, 'Nome Completo do acompanhante');
                if (acompName) {
                    const acompCpf = getVal(row, 'CPF do acompanhante');
                    participants.push({
                        id: `A-${Math.random()}`,
                        type: 'Acompanhante',
                        titularName: titular.name,
                        name: acompName,
                        city: titular.city,
                        uf: titular.uf,
                        email: titular.email, // Acompanhantes geralmente compartilham o contato
                        phone: titular.phone,
                        cpf: acompCpf || 'Não informado',
                        passport: getVal(row, 'Número do Passaporte do acompanhante: ') || getVal(row, 'Número do passaporte do acompanhante') || getVal(row, 'Passaporte do acompanhante'),
                        passportPhoto: findPassportPhoto(row, true),
                        tour: simplifyTour(getVal(row, 'roteiro do acompanhante') || getVal(row, 'experiência do acompanhante')),
                        allergies: getAllergies(row, [
                            'acompanhante possui alguma alergia alimentar',
                            'acompanhante possui alguma restrição alimentar',
                            'acompanhante possuí alguma condição médica',
                            'acompanhante necessita de assistência de mobilidade',
                            'Se sim, qual?'
                        ]),
                        emergency: {
                            name: getVal(row, 'emergência do acompanhante'),
                            phone: getVal(row, 'telefônico do acompanhante') || titular.emergency?.phone
                        }
                    });
                    acompanhantesCount++;
                }
            }
        });

        // De-duplication: Keep only the latest entry for each unique person
        const latestMap = new Map();
        participants.forEach(p => {
            const key = `${p.cpf}-${p.type}-${p.name?.toLowerCase().trim()}`;
            latestMap.set(key, p);
        });

        const finalParticipants = Array.from(latestMap.values());
        titularesCount = finalParticipants.filter(p => p.type === 'Titular').length;
        acompanhantesCount = finalParticipants.filter(p => p.type === 'Acompanhante').length;

        // Calculate tour statistics
        const tourCounts = {
            'City Tour': 0,
            'Cavernas Drach': 0,
            'Tarde Livre': 0,
            'Pendente': 0
        };

        finalParticipants.forEach(p => {
            const tour = p.tour || 'Pendente';
            if (tourCounts.hasOwnProperty(tour)) {
                tourCounts[tour]++;
            } else {
                tourCounts['Pendente']++;
            }
        });

        // Calculate locations directly from participants for robustness
        const cityCounts = {};
        finalParticipants.forEach(p => {
            if (!p.city) return;
            const key = `${p.city}|${p.uf}`;
            if (!cityCounts[key]) {
                cityCounts[key] = { Cidade: p.city, UF: p.uf, Qtd: 0 };
            }
            cityCounts[key].Qtd++;
        });

        const locations = Object.values(cityCounts).sort((a, b) => b.Qtd - a.Qtd);

        // Calculate allergy statistics
        const allergyStats = {};
        finalParticipants.forEach(p => {
            if (p.allergies) {
                p.allergies.forEach(all => {
                    const key = all.trim();
                    if (!allergyStats[key]) allergyStats[key] = 0;
                    allergyStats[key]++;
                });
            }
        });

        return {
            participants: finalParticipants,
            locations,
            summary: {
                totalDisparos: 112,
                respondidos: rsvpData.length,
                totalPessoas: finalParticipants.length,
                titulares: titularesCount,
                acompanhantes: acompanhantesCount,
                tours: tourCounts,
                allergyStats: allergyStats
            }
        };
    } catch (error) {
        console.error('Error fetching data:', error);
        throw error;
    }
};

export const fetchManagementData = async () => {
    try {
        const [dayRes, checklistRes, usersRes] = await Promise.all([
            fetch(SHEET_URLS.MANAGEMENT_DAY),
            fetch(SHEET_URLS.MANAGEMENT_CHECKLIST),
            fetch(SHEET_URLS.USERS_CREDENTIALS)
        ]);

        const [dayCsv, checklistCsv, usersCsv] = await Promise.all([
            dayRes.text(),
            checklistRes.text(),
            usersRes.text()
        ]);

        // Process Day-by-Day (Timeline)
        const dayData = Papa.parse(dayCsv, { skipEmptyLines: false }).data;
        const timeline = [];
        let currentDateGroup = '';

        for (let i = 0; i < dayData.length; i++) {
            const row = dayData[i];
            if (!row || row.length < 4) continue;
            const rowStr = row.join(',').toUpperCase();

            if (rowStr.includes('DATA:') && !row[4]) {
                currentDateGroup = row.find(c => c.toUpperCase().includes('DATA:'))?.replace(/DATA:\s*/i, '').trim() || '';
                continue;
            }

            // ID column is now index 0
            const [id, startDate, endDate, time, action, resp, coResp, agent, obs, status, history] = row;
            if (action && action.trim() && action !== 'Ação') {
                timeline.push({
                    id: (id || `timeline-${i}`).toString().trim(),
                    dateGroup: currentDateGroup,
                    startDate: (startDate || '').trim(),
                    endDate: (endDate || '').trim(),
                    date: endDate || startDate || currentDateGroup,
                    time: time,
                    action: action.trim(),
                    responsible: (resp || '').trim(),
                    coResponsible: (coResp || '').trim(),
                    agent: (agent || '').trim(),
                    observation: (obs || '').trim(),
                    status: (status || 'Pendente').trim(),
                    history: (history || '').trim()
                });
            }
        }

        // Process Checklist
        const checklistData = Papa.parse(checklistCsv, { skipEmptyLines: false }).data;
        const checklist = [];
        for (let i = 0; i < checklistData.length; i++) {
            const row = checklistData[i];
            if (!row || row.length < 6) continue;

            const [id, subject, resp, start, end, status, obs, history, category] = row;
            if (subject && subject.trim() && subject !== 'ASSUNTO') {
                checklist.push({
                    id: (id || `checklist-${i}`).toString().trim(),
                    subject: subject.trim(),
                    responsible: (resp || '').trim(),
                    startDate: (start || '').trim(),
                    endDate: (end || '').trim(),
                    status: (status || 'Pendente').trim(),
                    observation: (obs || '').trim(),
                    history: (history || '').trim(),
                    category: (category || '').trim()
                });
            }
        }

        // Process Users (for Agent mapping/dropdown)
        const usersData = Papa.parse(usersCsv, { header: true, skipEmptyLines: true }).data;
        const users = usersData.map(row => {
            const allKeys = Object.keys(row);
            const findValue = (targets) => {
                const key = allKeys.find(k => targets.includes(k.trim()));
                return key ? row[key] : null;
            };

            return {
                name: findValue(['Nome Completo', 'USUARIO', 'name', 'NOME']) || '',
                email: findValue(['Email', 'EMAIL', 'e-mail']) || '',
                role: findValue(['Nível de Acesso', 'Nivel de Acesso', 'PERFIL', 'role']) || 'Usuário'
            };
        }).filter(u => u.name && u.name !== '0');

        return { timeline, checklist, users };
    } catch (error) {
        console.error('Error fetching management data:', error);
        throw error;
    }
};
export const fetchUsers = async () => {
    try {
        const res = await fetch(SHEET_URLS.USERS_CREDENTIALS);
        const csv = await res.text();
        const data = Papa.parse(csv, { header: true, skipEmptyLines: true }).data;

        return data.map(row => {
            // Precise mapping based on actual CSV columns: Login, Senha, Nome Completo, Nível de Acesso
            const findValue = (keys, ...targets) => {
                for (const target of targets) {
                    const key = keys.find(k => k.toLowerCase().trim() === target.toLowerCase().trim());
                    if (key) return row[key];
                }
                return null;
            };

            const allKeys = Object.keys(row);

            const name = findValue(allKeys, 'Nome Completo', 'USUARIO', 'name', 'NOME') || '';
            const username = findValue(allKeys, 'Login', 'username', 'USUARIO') || '';
            const pin = findValue(allKeys, 'Senha', 'PIN', 'password') || '';
            const role = findValue(allKeys, 'Nível de Acesso', 'Nivel de Acesso', 'PERFIL', 'role') || 'Usuário';

            return {
                name: String(name).trim() || String(username).trim(),
                username: String(username).trim(),
                pin: String(pin).trim(),
                role: String(role).trim()
            };
        }).filter(u => u.name && u.name !== '0' && u.name !== 'undefined' && u.pin);
    } catch (error) {
        console.error('Error fetching users:', error);
        return [];
    }
};

/**
 * Persistência Remota via Google Apps Script
 * Esta função envia as alterações para a planilha mestre.
 * A URL será configurada após o deploy do script pelo usuário.
 */
const REMOTE_API_URL = 'https://script.google.com/macros/s/AKfycbw08lMIZSFCQPJBT1RNMUPufg-UI0jSsquaqod_y-PFkEliRRPS9uawuAoTbc_tkuz7Hg/exec';

export const updateTaskRemote = async (taskData, type, user) => {
    if (!REMOTE_API_URL) return { success: true, localOnly: true };
    try {
        const payload = {
            action: 'updateTask',
            data: {
                ...taskData,
                id: taskData.id,
                type: type,
                tab: type === 'timeline' ? 'Cronograma' : 'Checklist',
                user
            }
        };
        console.log('DEBUG: Enviando atualização:', payload);

        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });

        const text = await response.text();
        console.log('DEBUG: Resposta bruta da atualização:', text);

        if (!response.ok) {
            return { success: false, error: `HTTP ${response.status}: ${text}` };
        }

        try {
            return JSON.parse(text);
        } catch (e) {
            return { success: false, error: `JSON Parse Error: ${text}` };
        }
    } catch (error) {
        console.error('Erro ao salvar tarefa remotamente:', error);
        return { success: false, error: error.message };
    }
};

export const createTaskRemote = async (taskData, type, user) => {
    if (!REMOTE_API_URL) return { success: true, localOnly: true };
    try {
        const payload = {
            action: 'createTask',
            data: {
                ...taskData,
                type: type,                          // 'checklist'
                tab: type === 'timeline' ? 'Cronograma' : 'Checklist', // 'Checklist'
                user
            }
        };
        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });

        const text = await response.text();
        console.log('DEBUG: Resposta bruta da criação:', text);

        if (!response.ok) {
            return { success: false, error: `HTTP ${response.status}: ${text}` };
        }

        try {
            return JSON.parse(text);
        } catch (e) {
            return { success: false, error: `JSON Parse Error: ${text}` };
        }
    } catch (error) {
        console.error('Erro ao criar tarefa remotamente:', error);
        return { success: false, error: error.message };
    }
};

export const deleteTaskRemote = async (task, type, user) => {
    if (!REMOTE_API_URL) return { success: true, localOnly: true };
    try {
        const taskName = task.subject || task.action;
        const payload = {
            action: 'deleteTask',
            data: {
                id: task.id,
                type: type,
                tab: type === 'timeline' ? 'Cronograma' : 'Checklist',
                user,
                taskName
            }
        };
        console.log('DEBUG: Enviando exclusão:', payload);

        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });

        const text = await response.text();
        console.log('DEBUG: Resposta bruta da exclusão:', text);

        if (!response.ok) {
            return { success: false, error: `HTTP ${response.status}: ${text}` };
        }

        try {
            return JSON.parse(text);
        } catch (e) {
            return { success: false, error: `JSON Parse Error: ${text}` };
        }
    } catch (error) {
        console.error('Erro ao excluir tarefa remotamente:', error);
        return { success: false, error: error.message };
    }
};

export const moveTaskRemote = async (taskId, direction, type, user) => {
    if (!REMOTE_API_URL) return { success: true, localOnly: true };
    try {
        const payload = {
            action: 'moveTask',
            data: {
                id: taskId,
                direction,
                type: type,
                tab: type === 'timeline' ? 'Cronograma' : 'Checklist',
                user
            }
        };
        console.log('DEBUG: Enviando movimentação:', payload);

        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });

        const text = await response.text();
        console.log('DEBUG: Resposta bruta da movimentação:', text);

        if (!response.ok) {
            return { success: false, error: `HTTP ${response.status}: ${text}` };
        }

        try {
            return JSON.parse(text);
        } catch (e) {
            return { success: false, error: `JSON Parse Error: ${text}` };
        }
    } catch (error) {
        console.error('Erro ao movimentar tarefa:', error);
        return { success: false, error: error.message };
    }
};

export const fetchSystemLogsRemote = async () => {
    if (!REMOTE_API_URL) return [];
    try {
        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            // No mode: 'no-cors' here because we NEED to read the body.
            // Using text/plain keeps it a "simple request" to avoid preflight OPTIONS.
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ action: 'getLogs' })
        });
        const result = await response.json();
        return result.logs || [];
    } catch (error) {
        console.error('Erro ao buscar logs do sistema:', error);
        return [];
    }
};

export const changePINRemote = async (login, newPIN) => {
    if (!REMOTE_API_URL) return { success: false, error: 'API não configurada' };

    try {
        await fetch(REMOTE_API_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'changePIN',
                data: { login, newPIN }
            })
        });
        return { success: true };
    } catch (error) {
        console.error('Erro ao alterar PIN:', error);
        return { success: false, error };
    }
};

/**
 * REPOSITÓRIO: Envio de arquivos para o Drive
 */
export const uploadFileRemote = async (fileData, fileName, mimeType, user) => {
    if (!REMOTE_API_URL) return { success: false, error: 'API não configurada' };
    try {
        const payload = {
            action: 'uploadFile',
            data: {
                base64: fileData,
                name: fileName,
                mimeType,
                user
            }
        };

        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });

        const text = await response.text();
        return JSON.parse(text);
    } catch (error) {
        console.error('Erro ao realizar upload:', error);
        return { success: false, error: error.message };
    }
};

/**
 * REPOSITÓRIO: Listagem de arquivos do Drive
 */
export const fetchFilesRemote = async () => {
    if (!REMOTE_API_URL) return { success: false, files: [] };
    try {
        const response = await fetch(REMOTE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ action: 'listFiles' })
        });

        const text = await response.text();
        return JSON.parse(text);
    } catch (error) {
        console.error('Erro ao buscar arquivos:', error);
        return { success: false, files: [] };
    }
};
