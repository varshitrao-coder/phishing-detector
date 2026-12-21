# Phishing Detector: Chrome Extension

![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-f7df1e)
![Chrome](https://img.shields.io/badge/Chrome-Manifest%20V3-4285f4)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Tests](https://img.shields.io/badge/tests-node%20%7C%20pytest-brightgreen)

A Manifest V3 Chrome extension that warns you when a page or a QR code may be a phishing attempt. It uses a **whitelist** approach. Each trusted site is listed with its domain and the SHA-256 hash of its official logo. On every page the extension checks for punycode or homoglyph domains, checks that the host is on the whitelist, and checks that the page shows the real logo, byte for byte. A cloned page on a lookalike domain fails the domain check. A page with a swapped or subtly edited logo, even with one pixel changed, fails the hash check. A built-in QR scanner applies the same whitelist to links inside QR codes before you open them.

## Features

- **Domain whitelist:** exact host matching (including port), with optional subdomain matching per entry.
- **Homoglyph / IDN warning:** flags punycode hosts (`xn--…`), which are often used to fake brand names with lookalike Unicode characters.
- **Logo integrity check:** finds the trusted logo `<img>` on whitelisted pages and compares its SHA-256 hash with the stored hash. It uses a CORS fetch of the file bytes and falls back to a `<canvas>` pixel hash.
- **Late-loading logos:** a `MutationObserver` re-checks the page when the logo is added after load, for example on single-page apps.
- **QR code scanner:** reads codes from the camera with [jsQR](https://github.com/cozmo/jsQR) and labels the decoded URL as safe or not whitelisted.
- **Tamper demo tool:** a Python script that changes one pixel of a logo and shows that the SHA-256 hash no longer matches.

## How detection works

```mermaid
flowchart TD
    A[Page loads] --> B{Host is punycode<br/>xn--?}
    B -- yes --> W1[Alert: suspicious domain encoding]
    B -- no --> C
    W1 --> C{Host in WHITELIST?}
    C -- no --> W2[Alert: site NOT trusted]
    C -- yes --> D[Find img elements whose path<br/>matches a trusted logo path]
    D --> E[SHA-256 hash of logo<br/>fetch bytes, canvas fallback]
    E --> F{Hash equals<br/>trusted hash?}
    F -- yes --> OK[Verified: no alert]
    F -- no --> W3[Alert: unverified / mismatched logo]
    W3 --> G[MutationObserver re-checks<br/>until a verified logo appears]

    Q[Popup: Scan a QR code] --> R[scan.html: camera + jsQR]
    R --> S{Decoded URL host<br/>in WHITELIST?}
    S -- yes --> QS[SAFE QR]
    S -- no --> QW[SCAM ALERT: QR not whitelisted]
```

| Check | Where | Logic |
|---|---|---|
| Whitelist lookup | `extension/src/whitelist.js` → `findWhitelistEntry` | Case-insensitive exact match on `host` (hostname plus port); `*.domain` only when `includeSubdomains: true` |
| QR URL check | `whitelist.js` → `isWhitelistedUrl` | Parses the decoded text with `URL`; invalid URLs are never trusted. `https://bank.com@evil.io` resolves to `evil.io` and is rejected |
| Homoglyph | `whitelist.js` → `looksLikeHomoglyph` | Any host label starting with `xn--` |
| Logo verification | `extension/src/content.js` → `pageHasWhitelistedLogo` | Image pathname contains the trusted path, **and** its SHA-256 equals the stored hash |

## Tech stack

- JavaScript, Chrome Extensions **Manifest V3** (content script, action popup, extension page)
- Web Crypto API (`crypto.subtle.digest("SHA-256")`), Canvas API, `MediaDevices.getUserMedia`, `MutationObserver`
- [jsQR](https://github.com/cozmo/jsQR) for QR decoding
- Python (Pillow, NumPy) for the logo tamper demo
- Tests: Node's built-in `node:test` runner, plus `pytest`

## Project structure

```
phishing-detector/
├── extension/                  # Load this folder in Chrome
│   ├── manifest.json           # Manifest V3
│   ├── popup.html              # Toolbar popup with an "open QR scanner" button
│   ├── scan.html               # QR scanner page (camera)
│   ├── src/
│   │   ├── whitelist.js        # Trusted sites + pure matching helpers (shared)
│   │   ├── content.js          # Per-page domain / homoglyph / logo checks
│   │   ├── scan.js             # QR decode + whitelist check
│   │   └── popup.js            # Opens scan.html in a tab
│   └── vendor/
│       └── README.md           # How to download jsQR.js (not committed)
├── tools/
│   └── logo_tamper_demo.py     # One-pixel edit shows the hash changes
├── tests/
│   ├── whitelist.test.js       # node:test: matching logic
│   ├── manifest.test.js        # node:test: MV3 fields, referenced files exist
│   └── test_logo_tamper_demo.py
├── docs/images/                # Screenshots for this README
├── package.json                # npm test
├── requirements.txt            # Python tool + tests
└── LICENSE
```

## Setup

### 1. Get jsQR (needed only for the QR scanner)

Manifest V3 doesn't allow remotely hosted code, so download the library once:

```bash
curl -L -o extension/vendor/jsQR.js https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js
```

### 2. Configure trusted sites

Edit `WHITELIST` in `extension/src/whitelist.js`:

```js
{
  domain: "www.mybank.com",        // hostname[:port], as in window.location.host
  includeSubdomains: false,
  logos: [{ path: "/static/images/logo.png", hash: "<sha256 of the logo file>" }]
}
```

You can get a logo hash in either of two ways:
- Use the hash the extension prints in DevTools on that site: `[DEBUG] Computed hash: …`. If you set `hash` to `"PUT_BROWSER_HASH_HERE"`, it prints an `INSERT THIS HASH` line.
- Run `python tools/logo_tamper_demo.py path/to/logo.png`. The `Original hash` it prints is the SHA-256 of the file bytes, which matches the fetch-based hash the extension computes.

The two entries shipped in the file are examples: a local demo site at `127.0.0.1:5000` and a placeholder `www.mybank.com`.

### 3. Load the extension (Load unpacked)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the `extension/` folder.
4. Visit any site. Non-whitelisted sites show a warning. Click the toolbar icon and then **Scan a QR code** to open the scanner, and allow camera access.

## Usage examples

| Scenario | Result |
|---|---|
| Whitelisted host, genuine logo | No alert (DevTools shows `Logo hash VERIFIED`) |
| Whitelisted host, logo replaced or edited | `Scam alert! Unverified or mismatched website logo.` |
| Host not on the whitelist (e.g. `mybank-login.com`) | `This site is NOT trusted. Possible phishing attempt!` |
| Punycode host (e.g. `xn--pypal-4ve.com`) | `Suspicious domain encoding detected. Possible spoofing.` |
| QR code with `https://www.mybank.com/pay` | `SAFE QR` |
| QR code with `https://www.mybank.com.evil.io/` | `SCAM ALERT!! QR NOT WHITELISTED` |

Logo tamper demo:

```bash
pip install -r requirements.txt
python tools/logo_tamper_demo.py path/to/logo.jpg --out logo_modified.jpg
# Original hash: …
# Modified hash: …   (different, so the extension would flag it)
```

## Screenshots

_Screenshots to be added to `docs/images/`: the not-trusted alert, the logo mismatch alert, and the QR scanner page._

## Tests

```bash
npm test                 # 12 node:test cases: whitelist matching, homoglyphs, URL parsing, manifest validity
python -m pytest tests   # 3 cases: one-pixel perturbation and hash change
```

These need no browser, camera or network access.

## Results / notes

This is a rule-based extension. It has no trained model and no benchmark dataset, so there are no accuracy figures. To evaluate it, add the sites you want to protect to the whitelist. Then visit the real site, a copy of it on another host or port, and a copy with an edited logo, and confirm the alerts in the table above.

## Limitations and future work

- **Whitelist-only:** every site that isn't listed triggers a warning, so it suits a small set of protected sites (banking, internal portals) and is not meant for general browsing. A blocklist or reputation feed, or an ML URL classifier, would make it practical day to day.
- **`alert()` UI:** alerts block the page. An in-page banner or the extension badge would be less intrusive.
- **Hash method differences:** the fetch hash covers the file bytes and the canvas fallback covers the decoded pixels, so they give different digests for the same logo. Store the hash that matches how the site serves its logo, which is shown in the DevTools log. Cross-origin logos without CORS headers can't be hashed with either method.
- **Exact hashing is brittle:** a legitimate logo update or CDN re-compression breaks the match. A perceptual hash or CNN similarity would tolerate these changes and still catch fake logos.
- **Homoglyph check is coarse:** it flags all punycode, including legitimate internationalised domains, and it misses ASCII lookalikes such as `rn` for `m`. Edit-distance checks against whitelisted domains would cover more cases.
- **Whitelist is hard-coded:** moving it to `chrome.storage` with an options page would let users manage it without editing code.

## Acknowledgements

- [jsQR](https://github.com/cozmo/jsQR) by Cosmo Wolfe (Apache-2.0), used for QR decoding.

## License

[MIT](LICENSE) © 2026 Divya J
