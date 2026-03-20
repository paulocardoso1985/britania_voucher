import Papa from 'papaparse';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13p9NAcDBGJvMzJSNx0r4D33BkF2ycbHcPoDpYf9UZhU/export?format=csv&gid=1549519253';

async function main() {
    const res = await fetch(SHEET_CSV_URL);
    const text = await res.text();
    const { data } = Papa.parse(text, { header: false, skipEmptyLines: true });

    console.log('--- HEADERS ---');
    if (data[0]) {
        data[0].forEach((h, i) => console.log(`${i}: ${h}`));
    }

    console.log('--- ROW 1 DATA ---');
    if (data[1]) {
        data[1].forEach((d, i) => console.log(`${i}: ${d}`));
    } else {
        console.log('No row 1 data found!');
    }
}
main();
