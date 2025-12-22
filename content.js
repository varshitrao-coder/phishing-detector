// ===============================
// WHITELISTED DOMAINS & LOGOS
// ===============================
// IMPORTANT: Update the HASH values using the [DEBUG] logs printed in the browser console.
const WHITELIST = [
  {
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


// ===============================
// HELPERS
// ===============================

function getCurrentHost() {
  return window.location.host;
}

function getAbsolutePath(url) {
  try {
    const u = new URL(url, window.location.origin);
    return u.pathname;
  } catch (_) {
    return null;
  }
}


// -------- HASHING (Primary: fetch → SHA256, Fallback: <canvas>) --------
async function hashImage(url) {
  try {
    // ---- Try normal CORS fetch hashing ----
    const resp = await fetch(url, { mode: "cors" });
    if (resp.ok) {
      const buf = await resp.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buf);
      return [...new Uint8Array(digest)]
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch (err) {
    console.warn("[DEBUG] CORS fetch failed, switching to fallback hashing.", err);
  }

  // ---- Fallback: hash image drawn into <canvas> ----
  try {
    return await canvasHash(url);
  } catch (err) {
    console.warn("[DEBUG] Canvas-fallback hashing failed:", url, err);
    return null;
  }
}


// ---- Fallback hashing via <canvas> ----
async function canvasHash(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = async function () {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

        const digest = await crypto.subtle.digest(
          "SHA-256",
          new Uint8Array(data)
        );

        const hash = [...new Uint8Array(digest)]
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");

        resolve(hash);
      } catch (e) {
        reject(e);
      }
    };

    img.onerror = reject;
    img.src = url;
  });
}


// ===============================
// LOGO VALIDATION
// ===============================

async function pageHasWhitelistedLogo(allowedLogos) {
  const imgs = document.querySelectorAll("img");

  console.log(`[DEBUG] Found ${imgs.length} <img> elements.`);

  for (const img of imgs) {
    const path = getAbsolutePath(img.src);
    if (!path) continue;

    for (const { path: allowedPath, hash: trustedHash } of allowedLogos) {
      const matched =
        path === allowedPath ||
        path.endsWith(allowedPath) ||
        path.includes(allowedPath);

      if (!matched) continue;

      console.log("[DEBUG] Logo path matched:", path);

      const imgHash = await hashImage(img.src);
      console.log("[DEBUG] Computed hash:", imgHash);

      if (!trustedHash || trustedHash === "PUT_BROWSER_HASH_HERE") {
        console.log(
          `[DEBUG] INSERT THIS HASH in WHITELIST for ${allowedPath}:`,
          imgHash
        );
      }

      if (imgHash && imgHash === trustedHash) {
        console.log("[DEBUG] ✔ Logo hash VERIFIED.");
        return true;
      } else {
        console.warn("[DEBUG] ❌ HASH MISMATCH:", path);
      }
    }
  }

  console.warn("[DEBUG] ❌ No matching verified logos found.");
  return false;
}


// ===============================
// FIND MATCHING WHITELIST ENTRY
// ===============================

function findWhitelistEntry(host) {
  for (const entry of WHITELIST) {
    if (entry.domain === host) return entry;

    if (entry.includeSubdomains && host.endsWith("." + entry.domain)) {
      return entry;
    }
  }
  return null;
}

function looksLikeHomoglyph(host) {
  return /xn--/.test(host);
}


// ===============================
// MAIN EXECUTION
// ===============================

(async function () {
  const host = getCurrentHost();
  console.log("[DEBUG] Current host:", host);

  if (looksLikeHomoglyph(host)) {
    alert("⚠️ Suspicious domain encoding detected. Possible spoofing.");
  }

  const entry = findWhitelistEntry(host);
  if (!entry) {
    alert("⚠️ This site is NOT trusted. Possible phishing attempt!");
    return;
  }

  const ok = await pageHasWhitelistedLogo(entry.logos);
  if (!ok) {
    alert("⚠️ Scam alert! Unverified or mismatched website logo.");
  }

  // Observe dynamic content changes
  const observer = new MutationObserver(async () => {
    if (await pageHasWhitelistedLogo(entry.logos)) {
      console.log("[DEBUG] ✔ Logo appeared later — observer disabled.");
      observer.disconnect();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
