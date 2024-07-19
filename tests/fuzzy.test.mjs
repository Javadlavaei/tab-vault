import test from "node:test";
import assert from "node:assert/strict";
import { fuzzyScore, rankTabs } from "../src/fuzzy.js";

test("exact substring outranks loose subsequence", () => {
  const exact = fuzzyScore("django", "Django Documentation");
  const loose = fuzzyScore("django", "Data json API gateway notes");
  assert.ok(exact > loose);
});

test("returns -1 when query characters do not match in order", () => {
  assert.equal(fuzzyScore("xyz", "hello world"), -1);
});

test("rankTabs filters and sorts by relevance", () => {
  const tabs = [
    { id: 1, title: "YouTube", url: "https://youtube.com" },
    { id: 2, title: "GitHub Pull Requests", url: "https://github.com/org/repo/pulls" },
    { id: 3, title: "Notes on git hooks", url: "https://docs.local/git" }
  ];
  const res = rankTabs(tabs, "gh pr");
  assert.equal(res[0].id, 2);
  assert.equal(res.some((t) => t.id === 1), false);
});
