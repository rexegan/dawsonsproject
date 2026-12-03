/* Shared helpers, the question DSL, and per-year reference figures.
   Every figure here is a prompt for the interview, not a tax computation. Check the IRS instructions for the year before filing. */
window.TI = { secs: {}, add(s) { this.secs[s.id] = s; } };

const YN = ['Yes', 'No', 'Not sure'];
const WHO = ['Taxpayer', 'Spouse'];
const WHOJ = ['Taxpayer', 'Spouse', 'Joint'];
const n = v => { const x = parseFloat(String(v ?? '').replace(/[$,\s]/g, '')); return isFinite(x) ? x : 0; };
const is = (v, ...o) => o.includes(v);
const has = (v, x) => Array.isArray(v) && v.includes(x);
const usdf = v => (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
const numf = v => Math.round(v).toLocaleString('en-US');
const sum = (a, ids) => ids.reduce((t, id) => t + n(a[id]), 0);

const Q = {
  yn: (id, q, x) => ({ id, q, t: 'sel', o: YN, ...x }),
  sel: (id, q, o, x) => ({ id, q, t: 'sel', o, ...x }),
  multi: (id, q, o, x) => ({ id, q, t: 'multi', o, ...x }),
  usd: (id, q, x) => ({ id, q, t: 'usd', ...x }),
  num: (id, q, x) => ({ id, q, t: 'num', ...x }),
  txt: (id, q, x) => ({ id, q, t: 'txt', ...x }),
  date: (id, q, x) => ({ id, q, t: 'date', ...x }),
  long: (id, q, x) => ({ id, q, t: 'long', ...x }),
  note: (text, x) => ({ t: 'note', text, ...x }),
  box: (id, q, fn, x) => ({ id, q, t: 'box', fn, ...x }),
};

const STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','Outside the U.S.'];

const YEARS = {
  2020: { std: { s: 12400, mfj: 24800, hoh: 18650 }, addl: { m: 1300, s: 1650 }, mi: 0.575, miMed: 0.17, ssBase: 137700, s179: 1040000,
    bonus: '100%', meals: '50% of business meals', mealPct: 0.5, educator: 250, salt: 10000, ira: 6000, iraCatch: 1000, k401: 19500, sep: 57000,
    hsaS: 3550, hsaF: 7100, eicInv: 3650, ctc: '$2,000 per child under 17 (up to $1,400 refundable)', ctcAge: 17,
    k1099: 'over $20,000 and more than 200 transactions', nec: 600, hh: 2200, qbiS: 163300, qbiJ: 326600,
    charNI: 'up to $300 of cash gifts per return, deducted above the line', digital: 'virtual currency', rmdAge: 72 },
  2021: { std: { s: 12550, mfj: 25100, hoh: 18800 }, addl: { m: 1350, s: 1700 }, mi: 0.56, miMed: 0.16, ssBase: 142800, s179: 1050000,
    bonus: '100%', meals: '50%, but 100% for food and drinks bought from restaurants', mealPct: 0.5, restaurant100: true, educator: 250, salt: 10000,
    ira: 6000, iraCatch: 1000, k401: 19500, sep: 58000, hsaS: 3600, hsaF: 7200, eicInv: 10000,
    ctc: '$3,000 per child age 6 to 17, $3,600 under 6, fully refundable, with advance payments July to December', ctcAge: 18,
    k1099: 'over $20,000 and more than 200 transactions', nec: 600, hh: 2300, qbiS: 164900, qbiJ: 329800,
    charNI: 'up to $300 of cash gifts ($600 married filing jointly) on Form 1040 line 12b', digital: 'virtual currency', rmdAge: 72 },
  2022: { std: { s: 12950, mfj: 25900, hoh: 19400 }, addl: { m: 1400, s: 1750 }, mi: 0.585, mi2: 0.625, miMed: 0.18, miMed2: 0.22, ssBase: 147000, s179: 1080000,
    bonus: '100%', meals: '50%, but 100% for food and drinks bought from restaurants', mealPct: 0.5, restaurant100: true, educator: 300, salt: 10000,
    ira: 6000, iraCatch: 1000, k401: 20500, sep: 61000, hsaS: 3650, hsaF: 7300, eicInv: 10300, ctc: '$2,000 per child under 17 (up to $1,500 refundable)', ctcAge: 17,
    k1099: 'over $20,000 and more than 200 transactions', nec: 600, hh: 2400, qbiS: 170050, qbiJ: 340100, charNI: null, digital: 'digital assets', rmdAge: 72 },
  2023: { std: { s: 13850, mfj: 27700, hoh: 20800 }, addl: { m: 1500, s: 1850 }, mi: 0.655, miMed: 0.22, ssBase: 160200, s179: 1160000,
    bonus: '80%', meals: '50% of business meals', mealPct: 0.5, educator: 300, salt: 10000, ira: 6500, iraCatch: 1000, k401: 22500, sep: 66000,
    hsaS: 3850, hsaF: 7750, eicInv: 11000, ctc: '$2,000 per child under 17 (up to $1,600 refundable)', ctcAge: 17,
    k1099: 'over $20,000 and more than 200 transactions', nec: 600, hh: 2600, qbiS: 182100, qbiJ: 364200, charNI: null, digital: 'digital assets', rmdAge: 73 },
  2024: { std: { s: 14600, mfj: 29200, hoh: 21900 }, addl: { m: 1550, s: 1950 }, mi: 0.67, miMed: 0.21, ssBase: 168600, s179: 1220000,
    bonus: '60%', meals: '50% of business meals', mealPct: 0.5, educator: 300, salt: 10000, ira: 7000, iraCatch: 1000, k401: 23000, sep: 69000,
    hsaS: 4150, hsaF: 8300, eicInv: 11600, ctc: '$2,000 per child under 17 (up to $1,700 refundable)', ctcAge: 17,
    k1099: 'over $5,000 (transition year)', nec: 600, hh: 2700, qbiS: 191950, qbiJ: 383900, charNI: null, digital: 'digital assets', rmdAge: 73 },
  2025: { std: { s: 15750, mfj: 31500, hoh: 23625 }, addl: { m: 1600, s: 2000 }, mi: 0.70, miMed: 0.21, ssBase: 176100, s179: 2500000,
    bonus: '40% for property acquired by January 19, 2025, and 100% for property acquired after that date', meals: '50% of business meals', mealPct: 0.5,
    educator: 300, salt: 40000, saltNote: 'reduced when modified AGI is over $500,000, never below $10,000', ira: 7000, iraCatch: 1000, k401: 23500, sep: 70000,
    hsaS: 4300, hsaF: 8550, eicInv: 11950, ctc: '$2,200 per child under 17 (up to $1,700 refundable)', ctcAge: 17,
    k1099: 'over $20,000 and more than 200 transactions (the lower thresholds were repealed)', nec: 600, hh: 2800, qbiS: 197300, qbiJ: 394600,
    charNI: null, digital: 'digital assets', rmdAge: 73, obbba: true },
  2026: { preview: true, std: { s: 16100, mfj: 32200, hoh: 24150 }, addl: { m: 1650, s: 2050 }, mi: 0.725, miMed: 0.205, ssBase: 184500, s179: 2560000,
    bonus: '100%', meals: '50% of business meals', mealPct: 0.5, educator: 300, salt: 40400, saltNote: 'reduced when modified AGI is over $505,000, never below $10,000',
    ira: 7500, iraCatch: 1100, k401: 24500, sep: 72000, hsaS: 4400, hsaF: 8750, eicInv: 12200, ctc: '$2,200 per child under 17', ctcAge: 17,
    k1099: 'over $20,000 and more than 200 transactions', nec: 2000, hh: 3000, qbiS: 201775, qbiJ: 403500,
    charNI: 'up to $1,000 of cash gifts ($2,000 married filing jointly) without itemizing', digital: 'digital assets', rmdAge: 73, obbba: true },
};
Object.keys(YEARS).forEach(y => { YEARS[y].year = +y; });

const cents = r => (r * 100).toFixed(1).replace(/\.0$/, '') + '¢';
const miTxt = Y => Y.mi2 ? `${cents(Y.mi)} a mile January to June and ${cents(Y.mi2)} July to December` : `${cents(Y.mi)} a mile`;
const miMedTxt = Y => Y.miMed2 ? `${cents(Y.miMed)} a mile January to June and ${cents(Y.miMed2)} July to December` : `${cents(Y.miMed)} a mile`;
const stdFor = (g, Y) => {
  const fs = g.fs || '';
  if (fs.startsWith('Married filing jointly') || fs.startsWith('Qualifying')) return Y.std.mfj;
  if (fs.startsWith('Head')) return Y.std.hoh;
  return fs ? Y.std.s : 0;
};
const ageAtYearEnd = (dob, year) => { if (!dob) return null; const y = +String(dob).slice(0, 4); return y > 1900 ? year - y : null; };
