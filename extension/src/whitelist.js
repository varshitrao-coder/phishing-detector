/**
 * Shared whitelist configuration and pure matching helpers.
 *
 * Loaded as a classic script (content script, scan page) where it exposes a
 * global `PhishGuard` object, and also exported for Node so it can be tested
 * with `node --test`.
 *
 * IMPORTANT: replace the example entries below with the sites you trust.
 * Logo hashes are SHA-256 digests of the logo file bytes. You can get them from
 * the `[DEBUG]` lines the content script prints in the browser console, or by
 * running `python tools/logo_tamper_demo.py <logo-file>`.
 */
(function (root) {
  "use strict";

  /** @typedef {{ path: string, hash: string }} TrustedLogo */
  /** @typedef {{ domain: string, includeSubdomains: boolean, logos: TrustedLogo[] }} WhitelistEntry */

  /** Placeholder value meaning "hash not yet recorded". */
  const HASH_PLACEHOLDER = "PUT_BROWSER_HASH_HERE";

  /** @type {WhitelistEntry[]} */
  const WHITELIST = [
    {
      // Local demo bank site (e.g. a Flask app on port 5000).
      domain: "127.0.0.1:5000",
      includeSubdomains: false,
      logos: [
        {
          path: "/static/bank_logo.jpg",
          hash: "698ecf0f5d2513989ab56c80b15bf64efc4140170c4260ce63daf5174066890c"
        }
      ]
    },
    {
      // Example production domain: replace with a real site and logo hash.
      domain: "www.mybank.com",
      includeSubdomains: false,
      logos: [
        {
          path: "/static/images/logo.png",
          hash: "998ecf0f5d2513989ab56c80b15bf64efc4140170c4260ce63daf5174066890c"
        }
      ]
    }
  ];

  /**
   * Find the whitelist entry for a host (`hostname[:port]`).
   * Matches exactly, or as a subdomain when `includeSubdomains` is set.
   * @param {string} host
   * @param {WhitelistEntry[]} [list]
   * @returns {WhitelistEntry | null}
   */
  function findWhitelistEntry(host, list = WHITELIST) {
    if (!host) return null;
    const h = host.toLowerCase();
    for (const entry of list) {
      const domain = entry.domain.toLowerCase();
      if (domain === h) return entry;
      if (entry.includeSubdomains && h.endsWith("." + domain)) return entry;
    }
    return null;
  }

  /**
   * True if a full URL (e.g. decoded from a QR code) points at a whitelisted host.
   * Invalid URLs are never whitelisted.
   * @param {string} url
   * @param {WhitelistEntry[]} [list]
   * @returns {boolean}
   */
  function isWhitelistedUrl(url, list = WHITELIST) {
    try {
      return findWhitelistEntry(new URL(url).host, list) !== null;
    } catch {
      return false;
    }
  }

  /**
   * Flag punycode-encoded (IDN) hosts, a common homoglyph spoofing trick
   * such as `xn--pypal-4ve.com` rendering as "pаypal.com".
   * @param {string} host
   * @returns {boolean}
   */
  function looksLikeHomoglyph(host) {
    return /(^|\.)xn--/i.test(host || "");
  }

  /**
   * Resolve an image URL to its pathname, relative to `base`.
   * @param {string} url
   * @param {string} base
   * @returns {string | null}
   */
  function getPathname(url, base) {
    try {
      return new URL(url, base).pathname;
    } catch {
      return null;
    }
  }

  /**
   * True if an image path refers to a trusted logo path
   * (exact match, suffix, or substring, as in the original implementation).
   * @param {string} imagePath
   * @param {string} trustedPath
   * @returns {boolean}
   */
  function logoPathMatches(imagePath, trustedPath) {
    return Boolean(imagePath && trustedPath) && imagePath.includes(trustedPath);
  }

  /**
   * Hex-encode a byte buffer (used for SHA-256 digests).
   * @param {ArrayBuffer | Uint8Array} buffer
   * @returns {string}
   */
  function bytesToHex(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  const api = {
    HASH_PLACEHOLDER,
    WHITELIST,
    findWhitelistEntry,
    isWhitelistedUrl,
    looksLikeHomoglyph,
    getPathname,
    logoPathMatches,
    bytesToHex
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.PhishGuard = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
