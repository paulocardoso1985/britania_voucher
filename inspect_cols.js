import Papa from 'papaparse';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1549519253';

async function main() {
    const res = await fetch(SHEET_CSV_URL);
    const text = await res.text();
    const { data } = Papa.parse(text, { header: false, skipEmptyLines: true });

    if (data.length > 0) {
        const index_conn = 24;
        console.log(`--- VALORES NA COLUNA [24] '${data[0][index_conn]}' ---`);
        for (let i = 1; i < data.length; i++) {
            const val = data[i][index_conn];
            if (val && val.trim() !== '') {
                if (data[i][0].includes('Sandro') || data[i][0].includes('BENOIT')) {
                    console.log(`Linha ${i} [${data[i][0]}]: '${val}'`);
                }
            }
        }
    }
}
main();
