import w from './worker.mjs';
const call = async (p, init) => { const r = await w.fetch(new Request('https://x.dev' + p, init)); return [r.status, await r.json()]; };
const ibans = 'DE89370400440532013000 GB29NWBK60161331926819 FR1420041010050500013M02606 ES9121000418450200051332 BE68539007547034 NO9386011117947 PL61109010140000071219812874 EE382200221020145685 IT60X0542811101000000123456 NL91ABNA0417164300 CH9300762011623852957 MK07250120000058984 PT50000201231234567890154 HU42117730161111101800000000 CZ6508000000192000145399 HR1210010051863000160 SK3112000000198742637541 SI56263300012039086 MC5811222000010123456789030 IE29AIBK93115212345678 TR330006100519786457841326 GE29NB0000000101904917 VG96VPVG0000012345678901 LC55HEMM000100010012001200023015 RU0304452522540817810538091310419'.split(' ');
let bad = 0;
for (const i of ibans) { const [, r] = await call('/iban?iban=' + i); if (!r.valid) { bad++; console.log('IBAN FAIL', i, r.errors); } }
console.log('registry IBAN examples valid:', ibans.length - bad, '/', ibans.length);
for (const i of ['DE89370400440532013001', 'GB29NWBK6016133192681', 'XX123', 'de89 3704 0044 0532 0130 00']) { const [, r] = await call('/iban?iban=' + encodeURIComponent(i)); console.log(i, r.valid, r.errors); }
const [, de] = await call('/iban?iban=DE89370400440532013000'); console.log(JSON.stringify(de));
for (const b of ['DEUTDEFF', 'DEUTDEFF500', 'NWBKGB2L', 'HABAEE2X', 'DEUT1EFF', 'DEUTXXFF', 'ABCDDE']) { const [, r] = await call('/bic?bic=' + b); console.log(b, r.valid, r.errors); }
const [, bic] = await call('/bic?bic=DEUTDEFF500'); console.log(JSON.stringify(bic));
const [, vc] = await call('/vat/countries'); for (const c of vc.countries) { const [, r] = await call('/vat?vat=' + c.example); if (!r.valid) console.log('VAT EXAMPLE FAIL', c.example, r.errors); }
console.log('vat examples checked', vc.count);
for (const v of ['EE103049939', 'EE103049938', '103049939&country=EE', 'GR094259216', 'DE 136 695 976', 'IE6388047V', 'XX123', 'FRAB303265045']) { const [, r] = await call('/vat?vat=' + v.replace(/ /g, '%20')); console.log(v, r.valid, r.checksum_valid, r.errors); }
const [, ee] = await call('/vat?vat=EE103049939'); console.log(JSON.stringify(ee));
console.log(await call('/batch', { method: 'POST', body: JSON.stringify({ iban: ['DE89370400440532013000'], bic: ['DEUTDEFF'], vat: ['DE136695976', 'DE136695977'] }) }).then(([s, r]) => [s, r.count, r.vat.map(x => x.valid)]));
for (const p of ['/health', '/iban', '/nope', '/iban/countries']) { const [s, r] = await call(p); console.log(p, s, JSON.stringify(r).slice(0, 120)); }
console.log((await call('/batch', { method: 'POST', body: JSON.stringify({ iban: Array(51).fill('x') }) }))[0], (await call('/batch'))[0]);
