import Papa from 'papaparse';

const GROUP_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1493559527';

async function main() {
    const res = await fetch(GROUP_CSV_URL);
    const text = await res.text();
    const { data } = Papa.parse(text, { header: false, skipEmptyLines: true });

    if (data.length > 0) {
        console.log("--- BUSCANDO HEADER 'CLIENTE' ---");
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const found = row.some(cell => cell && typeof cell === 'string' && cell.includes('CLIENTE'));
            if (found) {
                console.log(`\nHeader encontrado na Linha ${i}:`);
                row.forEach((cell, idx) => {
                    if (cell && cell.trim() !== '') {
                        console.log(`  [${idx}] = '${cell}'`);
                    }
                });
            }
        }
    }
}
main();
