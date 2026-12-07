# IBAN, BIC & EU VAT Number Validator API

Small, fast HTTP API (Cloudflare Worker, single file, no dependencies, no data stored) for offline structural validation of banking and tax identifiers:

- `GET /iban?iban=DE89370400440532013000` - IBAN check for 88 countries (SWIFT registry): length, BBAN structure, ISO 7064 mod-97 checksum, plus national check digits for BE, CZ, EE, ES, FR, HR, HU, MC, NO, PL, PT, SI, SK, BA, ME, MK, RS. Returns the formatted IBAN, country, SEPA/EU membership and bank code / branch code / account number for 23 European countries.
- `GET /bic?bic=DEUTDEFF500` - BIC/SWIFT code structure: institution, ISO country, location, branch, primary office and test-BIC flags, 11-char form.
- `GET /vat?vat=DE136695976` (or `?vat=136695976&country=DE`) - VAT number format for all 27 EU states + XI, GB, CH, NO, with the official check-digit algorithm for 23 of them. Accepts spaces, dots, dashes, GR/UK aliases.
- `POST /batch` - up to 50 values in one call: `{"iban": [...], "bic": [...], "vat": [...]}`.
- `GET /iban/countries`, `GET /vat/countries` - supported countries, lengths, examples.

What it does NOT do: it does not look up banks or check that a VAT number is currently registered (no VIES calls). It tells you whether a value is well-formed and has correct check digits, which catches typos before you call slower external services.

Check-digit algorithms were cross-tested against the open-source python-stdnum/stdnum-js and ibantools libraries on 60,000+ generated values and the SWIFT registry examples.

Available on RapidAPI (search "IBAN, BIC & EU VAT Validator").

Built with AI assistance (Claude) and reviewed/tested by Pajaron OU. License: Apache-2.0.
