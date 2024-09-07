const KEY = "tabVaults";

export async function listVaults() {
  const data = await chrome.storage.local.get({ [KEY]: [] });
  return Array.isArray(data[KEY]) ? data[KEY] : [];
}

export async function saveVault(vault) {
  const vaults = await listVaults();
  vaults.unshift(vault);
  await chrome.storage.local.set({ [KEY]: vaults });
  return vaults;
}

export async function deleteVault(id) {
  const vaults = await listVaults();
  const next = vaults.filter((v) => v.id !== id);
  await chrome.storage.local.set({ [KEY]: next });
  return next;
}

export async function mergeVaults(incoming) {
  const existing = await listVaults();
  const ids = new Set(existing.map((v) => v.id));
  const merged = [...existing];
  for (const v of incoming) {
    if (!ids.has(v.id)) {
      merged.push(v);
      ids.add(v.id);
    }
  }
  await chrome.storage.local.set({ [KEY]: merged });
  return merged;
}
