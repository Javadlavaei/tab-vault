import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVaultSnapshot,
  canonicalUrl,
  findDuplicateTabIds,
  groupTabsByDomain,
  validateImportPayload
} from "../src/tabs_logic.js";

test("strips hash and tracking query params when normalizing urls", () => {
  const a = canonicalUrl("https://example.com/post?utm_source=x&id=5#top");
  const b = canonicalUrl("https://example.com/post?id=5");
  assert.equal(a, b);
});

test("detects duplicate tab ids while keeping first instance", () => {
  const tabs = [
    { id: 10, url: "https://example.com/a?utm_medium=email" },
    { id: 11, url: "https://example.com/b" },
    { id: 12, url: "https://example.com/a#section" }
  ];
  assert.deepEqual(findDuplicateTabIds(tabs), [12]);
});

test("groups tabs by domain descending by count", () => {
  const tabs = [
    { id: 1, url: "https://github.com/a" },
    { id: 2, url: "https://www.github.com/b" },
    { id: 3, url: "https://docs.python.org/3/" }
  ];
  const groups = groupTabsByDomain(tabs);
  assert.equal(groups[0][0], "github.com");
  assert.equal(groups[0][1].length, 2);
});

test("builds and validates vault snapshots", () => {
  const snap = buildVaultSnapshot("Backend", [
    { title: "Django", url: "https://djangoproject.com" },
    { title: "Extensions", url: "chrome://extensions" }
  ], 1725000000000);
  assert.equal(snap.tabs.length, 1);
  const validated = validateImportPayload({ vaults: [snap] });
  assert.equal(validated[0].name, "Backend");
  assert.throws(() => validateImportPayload({ nope: true }));
});
