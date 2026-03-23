import Papa from 'papaparse';

const NEW_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1Uf46QA2Y99g-42AiLF9UYbckvlCd8VGPKQUQjAsqk-E/export?format=csv';

async function main() {
    const res = await fetch(NEW_SHEET_URL);
    const text = await res.text();
    const { data } = Papa.parse(text, { header: false, skipEmptyLines: true });

    if (data.length > 0) {
        console.log("--- NOVA PLANILHA DE GRUPOS ---");
        // Imprime as primeiras 20 linhas de forma legível
        for (let i = 0; i < Math.min(data.length, 20); i++) {
            const row = data[i];
            console.log(`Linha ${i}:`);
            row.forEach((cell, idx) => {
                if (cell && cell.trim() !== '') {
                    console.log(`  [${idx}] = '${cell}'`);
                }
            });
        }
    } else {
        console.log("Planilha vazia ou com erro de download.");
    }
}
main();
