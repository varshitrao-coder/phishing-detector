/**
 * QR scanner page logic (scan.html).
 * Reads camera frames, decodes QR codes with jsQR, and checks the decoded URL
 * against the shared whitelist from `whitelist.js`.
 */
(function () {
  "use strict";

  const { isWhitelistedUrl } = globalThis.PhishGuard;
  const video = document.getElementById("cam");
  const status = document.getElementById("status");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let lastResult = null;

  if (typeof jsQR !== "function") {
    status.textContent = "jsQR.js is missing. See extension/vendor/README.md.";
    return;
  }

  navigator.mediaDevices
    .getUserMedia({ video: { facingMode: "environment" } })
    .then((stream) => {
      video.srcObject = stream;
    })
    .catch((err) => {
      status.textContent = "Camera access blocked: " + err;
    });

  /** Decode one frame and report the result; loops via requestAnimationFrame. */
  function scanFrame() {
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const qr = jsQR(imageData.data, canvas.width, canvas.height);

      // Only report a code once while it stays in front of the camera.
      if (qr && qr.data !== lastResult) {
        lastResult = qr.data;
        if (isWhitelistedUrl(qr.data)) {
          status.textContent = "✅ SAFE QR: " + qr.data;
          alert("✅ SAFE QR:\n" + qr.data);
        } else {
          status.textContent = "⚠️ QR NOT WHITELISTED: " + qr.data;
          alert("⚠️ SCAM ALERT!!\nQR NOT WHITELISTED:\n" + qr.data);
        }
      }
    }
    requestAnimationFrame(scanFrame);
  }

  video.addEventListener("playing", () => requestAnimationFrame(scanFrame), { once: true });
})();
