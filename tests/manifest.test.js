// Checks that manifest.json is valid Manifest V3 and every referenced file exists.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const extDir = path.join(__dirname, "..", "extension");
const manifest = JSON.parse(fs.readFileSync(path.join(extDir, "manifest.json"), "utf8"));

test("manifest has required MV3 fields", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.name);
  assert.match(manifest.version, /^\d+(\.\d+){0,3}$/);
});

test("files referenced by the manifest exist", () => {
  const files = [manifest.action.default_popup];
  for (const cs of manifest.content_scripts) files.push(...cs.js);
  for (const f of files) assert.ok(fs.existsSync(path.join(extDir, f)), `missing ${f}`);
});

test("whitelist.js is loaded before content.js", () => {
  const js = manifest.content_scripts[0].js;
  assert.ok(js.indexOf("src/whitelist.js") < js.indexOf("src/content.js"));
});
