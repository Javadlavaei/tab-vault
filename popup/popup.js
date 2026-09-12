import { filterByHost, rankTabs } from "../src/fuzzy.js";
import { deleteVault, listVaults, mergeVaults, saveVault } from "../src/storage.js";
import {
  buildVaultSnapshot,
  findDuplicateTabIds,
  groupTabsByDomain,
  validateImportPayload
} from "../src/tabs_logic.js";

const searchEl = document.getElementById("search");
const tabListEl = document.getElementById("tabList");
const vaultListEl = document.getElementById("vaultList");
const saveForm = document.getElementById("saveForm");
const vaultNameEl = document.getElementById("vaultName");
const dedupeBtn = document.getElementById("dedupeBtn");
const groupBtn = document.getElementById("groupBtn");
const exportBtn = document.getElementById("exportBtn");
const importInput = document.getElementById("importInput");
const statusEl = document.getElementById("status");

let allTabs = [];
let visibleTabs = [];
let selectedIndex = 0;

function flash(msg) {
  statusEl.textContent = msg;
  setTimeout(() => {
    if (statusEl.textContent === msg) statusEl.textContent = "";
  }, 2400);
}

function renderTabs() {
  const raw = searchEl.value.trim();
  if (raw.startsWith("site:")) {
    const [token, ...rest] = raw.split(/\s+/);
    const filtered = filterByHost(allTabs, token.slice(5));
    visibleTabs = rankTabs(filtered, rest.join(" "));
  } else {
    visibleTabs = rankTabs(allTabs, raw);
  }
  if (selectedIndex >= visibleTabs.length) selectedIndex = Math.max(0, visibleTabs.length - 1);
  tabListEl.innerHTML = "";

  visibleTabs.forEach((tab, idx) => {
    const li = document.createElement("li");
    if (idx === selectedIndex) li.classList.add("selected");

    const meta = document.createElement("div");
    meta.className = "meta";
    const title = document.createElement("div");
    title.className = "title";
    title.textContent = tab.title || tab.url;
    const url = document.createElement("div");
    url.className = "url";
    url.textContent = tab.url;
    meta.append(title, url);

    const closeBtn = document.createElement("button");
    closeBtn.className = "close-btn";
    closeBtn.textContent = "×";
    closeBtn.title = "Close tab";
    closeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await chrome.tabs.remove(tab.id);
      await loadTabs();
    });

    li.addEventListener("click", async () => {
      await chrome.tabs.update(tab.id, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
      window.close();
    });

    li.append(meta, closeBtn);
    tabListEl.append(li);
  });
}

async function loadTabs() {
  allTabs = await chrome.tabs.query({});
  const dupes = findDuplicateTabIds(allTabs);
  dedupeBtn.textContent = dupes.length ? `Dedupe (${dupes.length})` : "Dedupe";
  renderTabs();
}

async function renderVaults() {
  const vaults = await listVaults();
  vaultListEl.innerHTML = "";
  for (const v of vaults) {
    const li = document.createElement("li");
    const meta = document.createElement("div");
    meta.className = "meta";
    const title = document.createElement("div");
    title.className = "title";
    title.textContent = `${v.name} (${v.tabs.length})`;
    const url = document.createElement("div");
    url.className = "url";
    url.textContent = v.createdAt.slice(0, 10);
    meta.append(title, url);

    const delBtn = document.createElement("button");
    delBtn.className = "close-btn";
    delBtn.textContent = "×";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await deleteVault(v.id);
      await renderVaults();
    });

    li.addEventListener("click", async () => {
      const urls = v.tabs.map((t) => t.url);
      if (urls.length) await chrome.windows.create({ url: urls });
    });

    li.append(meta, delBtn);
    vaultListEl.append(li);
  }
}

searchEl.addEventListener("input", () => {
  selectedIndex = 0;
  renderTabs();
});

searchEl.addEventListener("keydown", async (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    selectedIndex = Math.min(selectedIndex + 1, Math.max(0, visibleTabs.length - 1));
    renderTabs();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    selectedIndex = Math.max(selectedIndex - 1, 0);
    renderTabs();
  } else if (e.key === "Enter" && visibleTabs[selectedIndex]) {
    const target = visibleTabs[selectedIndex];
    if (e.shiftKey) {
      await chrome.tabs.remove(target.id);
      await loadTabs();
      return;
    }
    await chrome.tabs.update(target.id, { active: true });
    await chrome.windows.update(target.windowId, { focused: true });
    window.close();
  }
});

dedupeBtn.addEventListener("click", async () => {
  const dupes = findDuplicateTabIds(allTabs);
  if (!dupes.length) {
    flash("No duplicates");
    return;
  }
  await chrome.tabs.remove(dupes);
  flash(`Closed ${dupes.length}`);
  await loadTabs();
});

groupBtn.addEventListener("click", async () => {
  const winTabs = await chrome.tabs.query({ currentWindow: true });
  const groups = groupTabsByDomain(winTabs);
  let created = 0;
  for (const [domain, items] of groups) {
    if (items.length < 2) continue;
    const groupId = await chrome.tabs.group({ tabIds: items.map((t) => t.id) });
    await chrome.tabGroups.update(groupId, { title: domain.split(".")[0], collapsed: false });
    created += 1;
  }
  flash(created ? `Grouped ${created}` : "No repeated domains");
});

saveForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = vaultNameEl.value.trim();
  if (!name) return;
  const winTabs = await chrome.tabs.query({ currentWindow: true });
  const snap = buildVaultSnapshot(name, winTabs);
  await saveVault(snap);
  vaultNameEl.value = "";
  flash("Saved");
  await renderVaults();
});

exportBtn.addEventListener("click", async () => {
  const vaults = await listVaults();
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), vaults }, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "tab-vault-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  flash("Exported");
});

importInput.addEventListener("change", async () => {
  const file = importInput.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const clean = validateImportPayload(parsed);
    await mergeVaults(clean);
    flash(`Imported ${clean.length}`);
    await renderVaults();
  } catch (err) {
    flash(err.message);
  } finally {
    importInput.value = "";
  }
});

loadTabs();
renderVaults();
