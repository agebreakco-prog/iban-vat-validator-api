// IBAN, BIC & EU VAT Number Validator API - Cloudflare Worker (single file, no deps).
// Offline structural validation only: no bank lookups, no VIES calls, no data stored.
// Endpoints: GET /iban?iban=  GET /bic?bic=  GET /vat?vat=[&country=]  GET /iban/countries
//            GET /vat/countries  POST /batch  GET /health
// AI-assisted code (Claude), reviewed and tested by Pajaron OU. Apache-2.0.

const json = (obj, status = 200) => new Response(JSON.stringify(obj, null, 2), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' },
});

// ---------------------------------------------------------------- IBAN
// Lengths from the SWIFT IBAN registry. Country names for readability.
const IBAN = {
  AD: [24, 'Andorra'], AE: [23, 'United Arab Emirates'], AL: [28, 'Albania'], AT: [20, 'Austria'], AZ: [28, 'Azerbaijan'],
  BA: [20, 'Bosnia and Herzegovina'], BE: [16, 'Belgium'], BG: [22, 'Bulgaria'], BH: [22, 'Bahrain'], BI: [27, 'Burundi'],
  BR: [29, 'Brazil'], BY: [28, 'Belarus'], CH: [21, 'Switzerland'], CR: [22, 'Costa Rica'], CY: [28, 'Cyprus'],
  CZ: [24, 'Czechia'], DE: [22, 'Germany'], DJ: [27, 'Djibouti'], DK: [18, 'Denmark'], DO: [28, 'Dominican Republic'],
  EE: [20, 'Estonia'], EG: [29, 'Egypt'], ES: [24, 'Spain'], FI: [18, 'Finland'], FK: [18, 'Falkland Islands'],
  FO: [18, 'Faroe Islands'], FR: [27, 'France'], GB: [22, 'United Kingdom'], GE: [22, 'Georgia'], GI: [23, 'Gibraltar'],
  GL: [18, 'Greenland'], GR: [27, 'Greece'], GT: [28, 'Guatemala'], HR: [21, 'Croatia'], HU: [28, 'Hungary'],
  IE: [22, 'Ireland'], IL: [23, 'Israel'], IQ: [23, 'Iraq'], IS: [26, 'Iceland'], IT: [27, 'Italy'],
  JO: [30, 'Jordan'], KW: [30, 'Kuwait'], KZ: [20, 'Kazakhstan'], LB: [28, 'Lebanon'], LC: [32, 'Saint Lucia'],
  LI: [21, 'Liechtenstein'], LT: [20, 'Lithuania'], LU: [20, 'Luxembourg'], LV: [21, 'Latvia'], LY: [25, 'Libya'],
  MC: [27, 'Monaco'], MD: [24, 'Moldova'], ME: [22, 'Montenegro'], MK: [19, 'North Macedonia'], MN: [20, 'Mongolia'],
  MR: [27, 'Mauritania'], MT: [31, 'Malta'], MU: [30, 'Mauritius'], NI: [28, 'Nicaragua'], NL: [18, 'Netherlands'],
  NO: [15, 'Norway'], OM: [23, 'Oman'], PK: [24, 'Pakistan'], PL: [28, 'Poland'], PS: [29, 'Palestine'],
  PT: [25, 'Portugal'], QA: [29, 'Qatar'], RO: [24, 'Romania'], RS: [22, 'Serbia'], RU: [33, 'Russia'],
  SA: [24, 'Saudi Arabia'], SC: [31, 'Seychelles'], SD: [18, 'Sudan'], SE: [24, 'Sweden'], SI: [19, 'Slovenia'],
  SK: [24, 'Slovakia'], SM: [27, 'San Marino'], SO: [23, 'Somalia'], ST: [25, 'Sao Tome and Principe'], SV: [28, 'El Salvador'],
  TL: [23, 'Timor-Leste'], TN: [24, 'Tunisia'], TR: [26, 'Turkey'], UA: [29, 'Ukraine'], VA: [22, 'Vatican City'],
  VG: [24, 'British Virgin Islands'], XK: [20, 'Kosovo'], YE: [30, 'Yemen'],
};
// BBAN structure per SWIFT IBAN registry: n = digits, a = upper-case letters, c = alphanumeric.
const BBAN_FMT = {
  AD: '4n4n12c', AE: '3n16n', AL: '8n16c', AT: '5n11n', AZ: '4a20c', BA: '3n3n8n2n', BE: '3n7n2n', BG: '4a4n2n8c', BH: '4a14c', BI: '5n5n11n2n',
  BR: '8n5n10n1a1c', BY: '4c4n16c', CH: '5n12c', CR: '4n14n', CY: '3n5n16c', CZ: '4n6n10n', DE: '8n10n', DJ: '5n5n11n2n', DK: '4n9n1n', DO: '4c20n',
  EE: '2n14n', EG: '4n4n17n', ES: '4n4n1n1n10n', FI: '3n11n', FK: '2a12n', FO: '4n9n1n', FR: '5n5n11c2n', GB: '4a6n8n', GE: '2a16n', GI: '4a15c',
  GL: '4n9n1n', GR: '3n4n16c', GT: '4c20c', HR: '7n10n', HU: '3n4n1n15n1n', IE: '4a6n8n', IL: '3n3n13n', IQ: '4a3n12n', IS: '4n2n6n10n', IT: '1a5n5n12c',
  JO: '4a4n18c', KW: '4a22c', KZ: '3n13c', LB: '4n20c', LC: '4a24c', LI: '5n12c', LT: '5n11n', LU: '3n13c', LV: '4a13c', LY: '3n3n15n',
  MC: '5n5n11c2n', MD: '2c18c', ME: '3n13n2n', MK: '3n10c2n', MN: '4n12n', MR: '5n5n11n2n', MT: '4a5n18c', MU: '4a2n2n12n3n3a', NI: '4a20n', NL: '4a10n',
  NO: '4n6n1n', OM: '3n16c', PK: '4a16c', PL: '8n16n', PS: '4a21c', PT: '4n4n11n2n', QA: '4a21c', RO: '4a16c', RS: '3n13n2n', RU: '9n5n15c',
  SA: '2n18c', SC: '4a2n2n16n3a', SD: '2n12n', SE: '3n16n1n', SI: '5n8n2n', SK: '4n6n10n', SM: '1a5n5n12c', SO: '4n3n12n', ST: '4n4n11n2n', SV: '4a20n',
  TL: '3n14n2n', TN: '2n3n13n2n', TR: '5n1n16c', UA: '6n19c', VA: '3n15n', VG: '4a16n', XK: '4n10n2n', YE: '4a4n18c',
};
const BBAN_RE = Object.fromEntries(Object.entries(BBAN_FMT).map(([k, f]) => [k, new RegExp('^' + [...f.matchAll(/(\d+)([nac])/g)].map(([, len, t]) => ({ n: '\\d', a: '[A-Z]', c: '[A-Z0-9]' })[t] + `{${len}}`).join('') + '$')]));
const EU = new Set('AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' '));
const SEPA = new Set([...EU, 'IS', 'LI', 'NO', 'CH', 'GB', 'MC', 'SM', 'VA', 'AD', 'GI']);
// BBAN layout (positions inside the BBAN) for common countries: [bankStart, bankLen, branchStart, branchLen, accountStart, accountLen]
const BBAN = {
  AT: [0, 5, null, 0, 5, 11], BE: [0, 3, null, 0, 3, 7], CH: [0, 5, null, 0, 5, 12], CZ: [0, 4, null, 0, 4, 16],
  DE: [0, 8, null, 0, 8, 10], DK: [0, 4, null, 0, 4, 10], EE: [0, 2, null, 0, 4, 11], ES: [0, 4, 4, 4, 10, 10],
  FI: [0, 3, null, 0, 3, 11], FR: [0, 5, 5, 5, 10, 11], GB: [0, 4, 4, 6, 10, 8], IE: [0, 4, 4, 6, 10, 8],
  IT: [1, 5, 6, 5, 11, 12], LT: [0, 5, null, 0, 5, 11], LU: [0, 3, null, 0, 3, 13], LV: [0, 4, null, 0, 4, 13],
  NL: [0, 4, null, 0, 4, 10], NO: [0, 4, null, 0, 4, 7], PL: [0, 3, 3, 4, 8, 16], PT: [0, 4, 4, 4, 8, 13],
  SE: [0, 3, null, 0, 3, 17], SI: [0, 2, 2, 3, 5, 10], SK: [0, 4, null, 0, 4, 16],
};
// National (domestic) check digits inside the BBAN, for countries where the algorithm is public and stable.
const dsum = (s, w) => [...s].reduce((a, ch, i) => a + Number(ch) * w[i], 0);
const m11 = (sum) => { const r = sum % 11; return r < 2 ? r : 11 - r; };
const m1110 = (s, c) => { let p = 10; for (const ch of s) { p = (p + Number(ch)) % 10 || 10; p = (p * 2) % 11; } return (11 - p) % 10 === c; };
const mod97str = (s) => { let r = 0; for (const ch of s) r = (r * 10 + Number(ch)) % 97; return r; };
const frConv = (s) => s.replace(/[A-Z]/g, (ch) => String('12345678912345678923456789'['ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch)]));
const NATIONAL = {
  BE: (b) => (Number(b.slice(0, 10)) % 97 || 97) === Number(b.slice(10)),
  ES: (b) => m11(dsum(b.slice(0, 8), [4, 8, 5, 10, 9, 7, 3, 6])) === +b[8] && m11(dsum(b.slice(10), [1, 2, 4, 8, 5, 10, 9, 7, 3, 6])) === +b[9],
  FR: (b) => mod97str(frConv(b)) === 0, MC: (b) => mod97str(frConv(b)) === 0,
  NO: (b) => { const r = dsum(b.slice(0, 10), [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]) % 11; return (r === 0 ? 0 : 11 - r) === +b[10]; },
  PL: (b) => (10 - dsum(b.slice(0, 7), [3, 9, 7, 1, 3, 9, 7]) % 10) % 10 === +b[7],
  EE: (b) => (10 - dsum(b.slice(2, 15), [7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7]) % 10) % 10 === +b[15],
  CZ: (b) => m11(dsum(b.slice(4, 9), [10, 5, 8, 4, 2])) === +b[9] && m11(dsum(b.slice(10, 19), [6, 3, 7, 9, 10, 5, 8, 4, 2])) === +b[19],
  HR: (b) => m1110(b.slice(0, 6), +b[6]) && m1110(b.slice(7, 16), +b[16]),
  HU: (b) => { const w = [9, 7, 3, 1, 9, 7, 3, 1, 9, 7, 3, 1, 9, 7, 3]; const c = (s, d) => (10 - dsum(s, w) % 10) % 10 === +d; return c(b.slice(0, 7), b[7]) && (b.endsWith('00000000') ? c(b.slice(8, 15), b[15]) : c(b.slice(8, 23), b[23])); },
};
for (const k of ['BA', 'ME', 'MK', 'PT', 'RS', 'SI']) NATIONAL[k] = (b) => (/^\d+$/.test(b) ? mod97str(b) === 1 : null);
NATIONAL.SK = NATIONAL.CZ;
const mod97 = (s) => { let r = 0; for (const ch of s) { const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch; for (const d of v) r = (r * 10 + +d) % 97; } return r; };

function validateIban(input) {
  const raw = String(input ?? '');
  const iban = raw.toUpperCase().replace(/^IBAN[:\s]*/, '').replace(/[\s\-.]/g, '');
  const errors = [];
  const country = iban.slice(0, 2);
  const spec = IBAN[country];
  if (!iban) errors.push('empty');
  else if (!/^[A-Z0-9]+$/.test(iban)) errors.push('invalid_characters');
  else if (!/^[A-Z]{2}\d{2}/.test(iban)) errors.push('invalid_prefix');
  if (iban && !spec) errors.push('unsupported_country');
  if (spec && iban.length !== spec[0]) errors.push(`invalid_length (expected ${spec[0]}, got ${iban.length})`);
  if (spec && iban.length === spec[0] && /^[A-Z0-9]+$/.test(iban) && BBAN_RE[country] && !BBAN_RE[country].test(iban.slice(4))) errors.push(`invalid_bban_format (expected ${BBAN_FMT[country]})`);
  let checksumValid = null;
  if (/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) checksumValid = mod97(iban.slice(4) + iban.slice(0, 4)) === 1;
  if (checksumValid === false) errors.push('checksum_failed');
  let nationalValid = null;
  if (!errors.length && NATIONAL[country]) { const r = NATIONAL[country](iban.slice(4)); nationalValid = r === null ? null : !!r; if (nationalValid === false) errors.push('national_check_digits_failed'); }
  const valid = errors.length === 0;
  const bban = iban.slice(4);
  let parts = null;
  const b = BBAN[country];
  if (valid && b) parts = { bank_code: bban.substr(b[0], b[1]) || null, branch_code: b[2] === null ? null : bban.substr(b[2], b[3]), account_number: bban.substr(b[4], b[5]) || null };
  return {
    input: raw, valid, iban: iban || null,
    iban_formatted: iban ? iban.replace(/(.{4})/g, '$1 ').trim() : null,
    country_code: spec ? country : null, country: spec ? spec[1] : null,
    check_digits: iban.slice(2, 4) || null, bban: bban || null, checksum_valid: checksumValid, national_check_valid: nationalValid,
    expected_length: spec ? spec[0] : null, length: iban.length,
    sepa_member: spec ? SEPA.has(country) : null, eu_member: spec ? EU.has(country) : null,
    ...(parts ? parts : {}), errors,
  };
}

// ---------------------------------------------------------------- BIC
const ISO2 = new Set(('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' '));
function validateBic(input) {
  const raw = String(input ?? '');
  const bic = raw.toUpperCase().replace(/[\s\-.]/g, '');
  const errors = [];
  if (!bic) errors.push('empty');
  else if (!/^[A-Z0-9]+$/.test(bic)) errors.push('invalid_characters');
  else if (bic.length !== 8 && bic.length !== 11) errors.push(`invalid_length (expected 8 or 11, got ${bic.length})`);
  else {
    if (!/^[A-Z]{4}$/.test(bic.slice(0, 4))) errors.push('invalid_institution_code (must be 4 letters)');
    if (!ISO2.has(bic.slice(4, 6))) errors.push('invalid_country_code');
    if (!/^[A-Z0-9]{2}$/.test(bic.slice(6, 8))) errors.push('invalid_location_code');
  }
  const valid = errors.length === 0;
  const loc = bic.slice(6, 8);
  return {
    input: raw, valid, bic: bic || null, bic11: valid ? (bic.length === 8 ? bic + 'XXX' : bic) : null,
    institution_code: valid ? bic.slice(0, 4) : null, country_code: valid ? bic.slice(4, 6) : null,
    location_code: valid ? loc : null, branch_code: valid ? (bic.slice(8, 11) || 'XXX') : null,
    is_primary_office: valid ? (bic.length === 8 || bic.endsWith('XXX')) : null,
    is_test_bic: valid ? loc[1] === '0' : null,
    errors,
  };
}

// ---------------------------------------------------------------- VAT
const digits = (s) => [...s].map(Number);
const wsum = (s, w) => digits(s).reduce((a, d, i) => a + d * w[i], 0);
const luhn = (s) => { let sum = 0; const d = digits(s).reverse(); d.forEach((v, i) => { if (i % 2) { v *= 2; if (v > 9) v -= 9; } sum += v; }); return sum % 10 === 0; };
const mod1110 = (s) => { let p = 10; const d = digits(s); for (let i = 0; i < d.length - 1; i++) { let x = (d[i] + p) % 10; if (x === 0) x = 10; p = (2 * x) % 11; } return (11 - p) % 10 === d[d.length - 1]; };

// country: [name, regex for the part after the prefix, checksum fn or null, example]
const VAT = {
  AT: ['Austria', /^U\d{8}$/, (n) => { const d = digits(n.slice(1)); let s = 0; for (let i = 0; i < 7; i++) { let v = d[i] * (i % 2 ? 2 : 1); if (v > 9) v = Math.floor(v / 10) + (v % 10); s += v; } return (10 - (s + 4) % 10) % 10 === d[7]; }, 'ATU13585627'],
  BE: ['Belgium', /^[01]\d{9}$/, (n) => 97 - (Number(n.slice(0, 8)) % 97) === Number(n.slice(8)), 'BE0403170701'],
  BG: ['Bulgaria', /^\d{9,10}$/, null, 'BG175074752'],
  CY: ['Cyprus', /^\d{8}[A-Z]$/, null, 'CY10259033P'],
  CZ: ['Czechia', /^\d{8,10}$/, null, 'CZ25123891'],
  DE: ['Germany', /^\d{9}$/, (n) => n[0] !== '0' && mod1110(n), 'DE136695976'],
  DK: ['Denmark', /^\d{8}$/, (n) => wsum(n, [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0, 'DK13585628'],
  EE: ['Estonia', /^10\d{7}$/, (n) => (10 - wsum(n.slice(0, 8), [3, 7, 1, 3, 7, 1, 3, 7]) % 10) % 10 === +n[8], 'EE103049939'],
  EL: ['Greece', /^\d{9}$/, (n) => wsum(n.slice(0, 8), [256, 128, 64, 32, 16, 8, 4, 2]) % 11 % 10 === +n[8], 'EL094259216'],
  ES: ['Spain', /^[A-Z0-9]\d{7}[A-Z0-9]$/, null, 'ESA28015865'],
  FI: ['Finland', /^\d{8}$/, (n) => { const r = wsum(n.slice(0, 7), [7, 9, 10, 5, 8, 4, 2]) % 11; const c = r === 0 ? 0 : 11 - r; return c !== 10 && c === +n[7]; }, 'FI20774740'],
  FR: ['France', /^[0-9A-HJ-NP-Z]{2}\d{9}$/, (n) => { if (n.slice(2, 5) !== '000' && !luhn(n.slice(2))) return false; return /^\d{2}/.test(n) ? (12 + 3 * (Number(n.slice(2)) % 97)) % 97 === Number(n.slice(0, 2)) : null; }, 'FR40303265045'],
  HR: ['Croatia', /^\d{11}$/, (n) => mod1110(n), 'HR33392005961'],
  HU: ['Hungary', /^\d{8}$/, (n) => (10 - wsum(n.slice(0, 7), [9, 7, 3, 1, 9, 7, 3]) % 10) % 10 === +n[7], 'HU12892312'],
  IE: ['Ireland', /^(\d{7}[A-W][A-IW]?|\d[A-Z+*]\d{5}[A-W])$/, null, 'IE6388047V'],
  IT: ['Italy', /^\d{11}$/, (n) => { const o = Number(n.slice(7, 10)); return ((o >= 1 && o <= 100) || [120, 121, 888, 999].includes(o)) && luhn(n); }, 'IT00743110157'],
  LT: ['Lithuania', /^(\d{9}|\d{12})$/, null, 'LT119511515'],
  LU: ['Luxembourg', /^\d{8}$/, (n) => Number(n.slice(0, 6)) % 89 === Number(n.slice(6)), 'LU15027442'],
  LV: ['Latvia', /^\d{11}$/, null, 'LV40003521600'],
  MT: ['Malta', /^\d{8}$/, null, 'MT11679112'],
  NL: ['Netherlands', /^\d{9}B\d{2}$/, (n) => { const d = n.slice(0, 9); const old = (wsum(d.slice(0, 8), [9, 8, 7, 6, 5, 4, 3, 2]) - +d[8]) % 11 === 0; return old || mod97('NL' + n) === 1; }, 'NL004495445B01'],
  PL: ['Poland', /^\d{10}$/, (n) => { const c = wsum(n.slice(0, 9), [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11; return c !== 10 && c === +n[9]; }, 'PL5260250274'],
  PT: ['Portugal', /^\d{9}$/, (n) => { let c = 11 - wsum(n.slice(0, 8), [9, 8, 7, 6, 5, 4, 3, 2]) % 11; if (c >= 10) c = 0; return c === +n[8]; }, 'PT501964843'],
  RO: ['Romania', /^[1-9]\d{1,9}$/, (n) => { const p = n.padStart(10, '0'); const c = wsum(p.slice(0, 9), [7, 5, 3, 2, 1, 7, 5, 3, 2]) * 10 % 11 % 10; return c === +p[9]; }, 'RO18547290'],
  SE: ['Sweden', /^\d{10}01$/, (n) => luhn(n.slice(0, 10)), 'SE556703748501'],
  SI: ['Slovenia', /^[1-9]\d{7}$/, (n) => { const r = 11 - wsum(n.slice(0, 7), [8, 7, 6, 5, 4, 3, 2]) % 11; if (r === 11) return false; return (r === 10 ? 0 : r) === +n[7]; }, 'SI50223054'],
  SK: ['Slovakia', /^[1-9]\d[234789]\d{7}$/, (n) => BigInt(n) % 11n === 0n, 'SK2020273893'],
  XI: ['Northern Ireland (UK)', /^(\d{9}|\d{12}|GD[0-4]\d{2}|HA[5-9]\d{2})$/, (n) => gbCheck(n), 'XI980780684'],
  GB: ['United Kingdom', /^(\d{9}|\d{12}|GD[0-4]\d{2}|HA[5-9]\d{2})$/, (n) => gbCheck(n), 'GB980780684'],
  CH: ['Switzerland', /^E\d{9}(MWST|TVA|IVA)?$/, (n) => { const d = n.slice(1, 10); let c = 11 - wsum(d.slice(0, 8), [5, 4, 3, 2, 7, 6, 5, 4]) % 11; if (c === 11) c = 0; return c !== 10 && c === +d[8]; }, 'CHE116281710MWST'],
  NO: ['Norway', /^\d{9}(MVA)?$/, (n) => { let c = 11 - wsum(n.slice(0, 8), [3, 2, 7, 6, 5, 4, 3, 2]) % 11; if (c === 11) c = 0; return c !== 10 && c === +n[8]; }, 'NO923609016MVA'],
};
function gbCheck(n) {
  if (!/^\d/.test(n)) return null; // government departments / health authorities: format only
  const d = n.slice(0, 9);
  const s = (wsum(d.slice(0, 7), [8, 7, 6, 5, 4, 3, 2]) + Number(d.slice(7))) % 97;
  return Number(d.slice(0, 3)) >= 100 ? [0, 42, 55].includes(s) : s === 0;
}
const VAT_ALIASES = { GR: 'EL', UK: 'GB' };

function validateVat(input, countryHint) {
  const raw = String(input ?? '');
  let v = raw.toUpperCase().replace(/[\s\-.,/]/g, '');
  let cc = v.slice(0, 2);
  const hint = countryHint ? String(countryHint).toUpperCase().trim() : '';
  if (!/^[A-Z]{2}/.test(v) || !VAT[VAT_ALIASES[cc] || cc] && hint) {
    if (hint) { cc = hint; v = (VAT_ALIASES[cc] || cc) + v; }
  }
  cc = VAT_ALIASES[cc] || cc;
  if (v.startsWith('GR')) v = 'EL' + v.slice(2);
  if (v.startsWith('UK')) v = 'GB' + v.slice(2);
  const spec = VAT[cc];
  const number = v.slice(2);
  const errors = [];
  if (!v) errors.push('empty');
  else if (!spec) errors.push('unsupported_or_missing_country_prefix');
  let formatValid = null, checksumValid = null;
  if (spec) {
    formatValid = spec[1].test(number);
    if (!formatValid) errors.push('invalid_format');
    else if (spec[2]) { const r = spec[2](number); checksumValid = r === null ? null : !!r; if (checksumValid === false) errors.push('checksum_failed'); }
  }
  const valid = errors.length === 0;
  return {
    input: raw, valid, vat_number: spec ? cc + number : v || null, country_code: spec ? cc : null, country: spec ? spec[0] : null,
    number: spec ? number : null, format_valid: formatValid, checksum_valid: checksumValid,
    checksum_supported: spec ? !!spec[2] : null, eu_member: spec ? (EU.has(cc === 'EL' ? 'GR' : cc) || false) : null,
    note: 'Offline structural check (format + check digit). It does not confirm the number is currently registered/active; use VIES for that.',
    errors,
  };
}

// ---------------------------------------------------------------- router
const LIMIT = 50;
export default {
  async fetch(request, env = {}) {
    const PROXY_SECRET = env.RAPIDAPI_PROXY_SECRET || '';
    const u = new URL(request.url);
    const path = u.pathname.replace(/\/+$/, '') || '/';
    const endpoints = ['GET /iban?iban=', 'GET /bic?bic=', 'GET /vat?vat=&country=', 'GET /iban/countries', 'GET /vat/countries', 'POST /batch'];
    if (path === '/health' || path === '/') return json({ ok: true, service: 'IBAN, BIC & EU VAT Number Validator API', endpoints });
    if (PROXY_SECRET && request.headers.get('x-rapidapi-proxy-secret') !== PROXY_SECRET) return json({ error: 'Forbidden: use the API through RapidAPI' }, 403);
    const q = (k) => u.searchParams.get(k);
    if (request.method === 'GET') {
      if (path === '/iban') { const x = q('iban') ?? q('value'); return x ? json(validateIban(x)) : json({ error: 'Query parameter "iban" is required. Example: ?iban=DE89370400440532013000' }, 400); }
      if (path === '/bic') { const x = q('bic') ?? q('swift') ?? q('value'); return x ? json(validateBic(x)) : json({ error: 'Query parameter "bic" is required. Example: ?bic=DEUTDEFF' }, 400); }
      if (path === '/vat') { const x = q('vat') ?? q('value'); return x ? json(validateVat(x, q('country'))) : json({ error: 'Query parameter "vat" is required. Example: ?vat=DE136695976' }, 400); }
      if (path === '/iban/countries') return json({ count: Object.keys(IBAN).length, countries: Object.entries(IBAN).map(([code, [length, name]]) => ({ code, name, iban_length: length, sepa_member: SEPA.has(code), eu_member: EU.has(code) })) });
      if (path === '/vat/countries') return json({ count: Object.keys(VAT).length, countries: Object.entries(VAT).map(([code, [name, , chk, example]]) => ({ code, name, checksum_supported: !!chk, example })) });
    }
    if (path === '/batch') {
      if (request.method !== 'POST') return json({ error: 'Use POST with JSON body {"iban":[...],"bic":[...],"vat":[...]}' }, 405);
      let body; try { body = await request.json(); } catch { return json({ error: 'Body must be JSON: {"iban":[...],"bic":[...],"vat":[...]}' }, 400); }
      const arr = (k) => (Array.isArray(body?.[k]) ? body[k] : []);
      const total = arr('iban').length + arr('bic').length + arr('vat').length;
      if (!total) return json({ error: 'Provide at least one of "iban", "bic", "vat" as arrays of strings' }, 400);
      if (total > LIMIT) return json({ error: `Max ${LIMIT} values per batch (got ${total})` }, 413);
      return json({ count: total, iban: arr('iban').map((x) => validateIban(x)), bic: arr('bic').map((x) => validateBic(x)), vat: arr('vat').map((x) => validateVat(x)) });
    }
    return json({ error: 'Not found', endpoints }, 404);
  },
};
