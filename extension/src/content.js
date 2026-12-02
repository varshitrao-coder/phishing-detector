/**
 * Content script: runs on every page and checks
 *   1. punycode / homoglyph-looking hosts,
 *   2. whether the host is on the whitelist,
 *   3. whether the page shows the site's trusted logo, verified by SHA-256 hash.
 *
 * Depends on `whitelist.js` (loaded first via manifest.json) for the
 * `PhishGuard` global.
 */
(function () {
  "use strict";

  const {
    HASH_PLACEHOLDER,
    findWhitelistEntry,
    looksLikeHomoglyph,
    getPathname,
    logoPathMatches,
    bytesToHex
  } = globalThis.PhishGuard;

  /**
   * SHA-256 of an image. Tries a CORS fetch of the raw file bytes first,
   * then falls back to hashing the decoded pixels drawn into a <canvas>.
   * Note: the two methods produce different digests for the same image.
   * @param {string} url
   * @returns {Promise<string | null>}
   */
  async function hashImage(url) {
    try {
      const resp = await fetch(url, { mode: "cors" });
      if (resp.ok) {
        const digest = await crypto.subtle.digest("SHA-256", await resp.arrayBuffer());
        return bytesToHex(digest);
      }
    } catch (err) {
      console.warn("[DEBUG] CORS fetch failed, switching to canvas hashing.", err);
    }

    try {
      return await canvasHash(url);
    } catch (err) {
      console.warn("[DEBUG] Canvas hashing failed:", url, err);
      return null;
    }
  }

  /**
   * SHA-256 of an image's RGBA pixel data, via an off-screen <canvas>.
   * @param {string} url
   * @returns {Promise<string>}
   */
  function canvasHash(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = async () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(data));
          resolve(bytesToHex(digest));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  /**
   * True if any <img> on the page matches a trusted logo path AND hash.
   * @param {{ path: string, hash: string }[]} trustedLogos
   * @returns {Promise<boolean>}
   */
  async function pageHasWhitelistedLogo(trustedLogos) {
    const imgs = document.querySelectorAll("img");
    console.log(`[DEBUG] Found ${imgs.length} <img> elements.`);

    for (const img of imgs) {
      const path = getPathname(img.src, window.location.origin);
      if (!path) continue;

      for (const { path: trustedPath, hash: trustedHash } of trustedLogos) {
        if (!logoPathMatches(path, trustedPath)) continue;

        console.log("[DEBUG] Logo path matched:", path);
        const imgHash = await hashImage(img.src);
        console.log("[DEBUG] Computed hash:", imgHash);

        if (!trustedHash || trustedHash === HASH_PLACEHOLDER) {
          console.log(`[DEBUG] INSERT THIS HASH in WHITELIST for ${trustedPath}:`, imgHash);
        }

        if (imgHash && imgHash === trustedHash) {
          console.log("[DEBUG] Logo hash VERIFIED.");
          return true;
        }
        console.warn("[DEBUG] HASH MISMATCH:", path);
      }
    }

    console.warn("[DEBUG] No matching verified logos found.");
    return false;
  }

  async function main() {
    const host = window.location.host;
    console.log("[DEBUG] Current host:", host);

    if (looksLikeHomoglyph(host)) {
      alert("⚠️ Suspicious domain encoding detected. Possible spoofing.");
    }

    const entry = findWhitelistEntry(host);
    if (!entry) {
      alert("⚠️ This site is NOT trusted. Possible phishing attempt!");
      return;
    }

    if (await pageHasWhitelistedLogo(entry.logos)) return;
    alert("⚠️ Scam alert! Unverified or mismatched website logo.");

    // The logo may be injected later by client-side rendering: keep watching
    // and stop once a verified logo appears. `checking` avoids overlapping
    // re-scans when many DOM mutations arrive at once.
    let checking = false;
    const observer = new MutationObserver(async () => {
      if (checking) return;
      checking = true;
      try {
        if (await pageHasWhitelistedLogo(entry.logos)) {
          console.log("[DEBUG] Logo appeared later; observer disabled.");
          observer.disconnect();
        }
      } finally {
        checking = false;
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  main();
})();
