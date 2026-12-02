// Unit tests for the pure whitelist helpers. Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const pg = require("../extension/src/whitelist.js");

const LIST = [
  { domain: "example.com", includeSubdomains: true, logos: [] },
  { domain: "www.mybank.com", includeSubdomains: false, logos: [] },
  { domain: "127.0.0.1:5000", includeSubdomains: false, logos: [] }
];

test("exact host matches", () => {
  assert.equal(pg.findWhitelistEntry("www.mybank.com", LIST), LIST[1]);
  assert.equal(pg.findWhitelistEntry("127.0.0.1:5000", LIST), LIST[2]);
});

test("host matching is case-insensitive", () => {
  assert.equal(pg.findWhitelistEntry("WWW.MyBank.com", LIST), LIST[1]);
});

test("subdomains only match when includeSubdomains is set", () => {
  assert.equal(pg.findWhitelistEntry("login.example.com", LIST), LIST[0]);
  assert.equal(pg.findWhitelistEntry("login.www.mybank.com", LIST), null);
});

test("lookalike hosts do not match", () => {
  assert.equal(pg.findWhitelistEntry("badexample.com", LIST), null);
  assert.equal(pg.findWhitelistEntry("www.mybank.com.evil.io", LIST), null);
  assert.equal(pg.findWhitelistEntry("127.0.0.1:5001", LIST), null);
  assert.equal(pg.findWhitelistEntry("", LIST), null);
});

test("isWhitelistedUrl checks QR-decoded URLs", () => {
  assert.equal(pg.isWhitelistedUrl("https://www.mybank.com/login?x=1", LIST), true);
  assert.equal(pg.isWhitelistedUrl("http://127.0.0.1:5000/", LIST), true);
  assert.equal(pg.isWhitelistedUrl("https://mybank.com/", LIST), false);
  assert.equal(pg.isWhitelistedUrl("https://www.mybank.com@evil.io/", LIST), false);
  assert.equal(pg.isWhitelistedUrl("not a url", LIST), false);
});

test("punycode hosts are flagged as possible homoglyphs", () => {
  assert.equal(pg.looksLikeHomoglyph("xn--pypal-4ve.com"), true);
  assert.equal(pg.looksLikeHomoglyph("login.xn--80ak6aa92e.com"), true);
  assert.equal(pg.looksLikeHomoglyph("paypal.com"), false);
});

test("logo path matching and pathname resolution", () => {
  assert.equal(pg.getPathname("/static/bank_logo.jpg?v=2", "http://127.0.0.1:5000"), "/static/bank_logo.jpg");
  assert.equal(pg.logoPathMatches("/static/bank_logo.jpg", "/static/bank_logo.jpg"), true);
  assert.equal(pg.logoPathMatches("/cdn/static/bank_logo.jpg", "/static/bank_logo.jpg"), true);
  assert.equal(pg.logoPathMatches("/static/other.jpg", "/static/bank_logo.jpg"), false);
  assert.equal(pg.logoPathMatches(null, "/static/bank_logo.jpg"), false);
});

test("bytesToHex produces the standard SHA-256 hex encoding", async () => {
  assert.equal(pg.bytesToHex(new Uint8Array([0, 15, 255])), "000fff");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("abc"));
  assert.equal(pg.bytesToHex(digest), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("default whitelist entries are well formed", () => {
  for (const entry of pg.WHITELIST) {
    assert.equal(typeof entry.domain, "string");
    assert.equal(typeof entry.includeSubdomains, "boolean");
    for (const logo of entry.logos) {
      assert.match(logo.path, /^\//);
      assert.match(logo.hash, /^[0-9a-f]{64}$/);
    }
  }
});
