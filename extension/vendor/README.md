# Third-party: jsQR

The QR scanner uses [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0).
Manifest V3 does not allow remotely hosted code, so the library must be a local
file. Download it once into this folder:

```bash
curl -L -o extension/vendor/jsQR.js https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js
```

The page checks still work without it. Only the QR scanner page needs it.
