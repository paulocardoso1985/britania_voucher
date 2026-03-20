import Papa from 'papaparse';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1549519253';

async function main() {
    const res = await fetch(SHEET_CSV_URL);
    const text = await res.text();
    const { data } = Papa.parse(text, { header: false, skipEmptyLines: true });

    if (data.length > 1) {
        console.log(`Total colunas na linha 0 (Header): ${data[0].length}`);
        console.log(`Total colunas na linha 1 (Dado): ${data[1].length}`);
        const max = Math.max(data[0].length, data[1].length);
        console.log("--- TODOS OS INDICES ---");
        for (let i = 0; i < max; i++) {
            console.log(`[${i}] H: '${data[0][i] || ''}' | D: '${data[1][i] || ''}'`);
        }
    } else {
        console.log("Planilha vazia ou com apenas uma linha.");
    }
}
main();
