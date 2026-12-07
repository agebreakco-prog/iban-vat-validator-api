# IBAN, BIC & EU VAT Number Validator API

[![RapidAPI](https://img.shields.io/badge/RapidAPI-IBAN%2C%20BIC%20%26%20EU%20VAT%20Validator-0055DA?logo=rapid&logoColor=white)](https://rapidapi.com/agebreak/api/iban-bic-eu-vat-validator) [![Free plan](https://img.shields.io/badge/free%20plan-100%20req%2Fmonth-2ea44f)](https://rapidapi.com/agebreak/api/iban-bic-eu-vat-validator/pricing)

Small, fast HTTP API (Cloudflare Worker, single file, no dependencies, no data stored) for offline structural validation of banking and tax identifiers:

- `GET /iban?iban=DE89370400440532013000` - IBAN check for 88 countries (SWIFT registry): length, BBAN structure, ISO 7064 mod-97 checksum, plus national check digits for BE, CZ, EE, ES, FR, HR, HU, MC, NO, PL, PT, SI, SK, BA, ME, MK, RS. Returns the formatted IBAN, country, SEPA/EU membership and bank code / branch code / account number for 23 European countries.
- `GET /bic?bic=DEUTDEFF500` - BIC/SWIFT code structure: institution, ISO country, location, branch, primary office and test-BIC flags, 11-char form.
- `GET /vat?vat=DE136695976` (or `?vat=136695976&country=DE`) - VAT number format for all 27 EU states + XI, GB, CH, NO, with the official check-digit algorithm for 23 of them. Accepts spaces, dots, dashes, GR/UK aliases.
- `POST /batch` - up to 50 values in one call: `{"iban": [...], "bic": [...], "vat": [...]}`.
- `GET /iban/countries`, `GET /vat/countries` - supported countries, lengths, examples.

What it does NOT do: it does not look up banks or check that a VAT number is currently registered (no VIES calls). It tells you whether a value is well-formed and has correct check digits, which catches typos before you call slower external services.

Check-digit algorithms were cross-tested against the open-source python-stdnum/stdnum-js and ibantools libraries on 60,000+ generated values and the SWIFT registry examples.

## Use it on RapidAPI

**[IBAN, BIC & EU VAT Validator on RapidAPI](https://rapidapi.com/agebreak/api/iban-bic-eu-vat-validator)** - hosted, nothing to deploy. Free BASIC plan (100 requests/month) to try it, paid plan for volume.

```bash
curl -s "https://iban-bic-eu-vat-validator.p.rapidapi.com/iban?iban=DE89370400440532013000" \
  -H "x-rapidapi-key: $RAPIDAPI_KEY" \
  -H "x-rapidapi-host: iban-bic-eu-vat-validator.p.rapidapi.com"
```

Tutorial: [Validate IBAN and EU VAT numbers in JavaScript and Python (check digits explained)](https://dev.to/agebreakcoprog/validate-iban-and-eu-vat-numbers-in-javascript-and-python-check-digits-explained-3m3g)

Built with AI assistance (Claude) and reviewed/tested by Pajaron OU. License: Apache-2.0.
