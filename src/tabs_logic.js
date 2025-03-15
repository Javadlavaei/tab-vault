const TRACKING_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "ref",
  "mc_cid",
  "mc_eid",
  "igshid"
];

export function canonicalUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    u.hash = "";
    for (const p of TRACKING_PARAMS) u.searchParams.delete(p);
    u.searchParams.sort();
    let out = u.toString();
    if (out.endsWith("/") && u.pathname === "/" && !u.search) {
      out = out.slice(0, -1);
    }
    return out;
  } catch {
    return (rawUrl || "").trim();
  }
}

export function findDuplicateTabIds(tabs) {
  const seen = new Set();
  const duplicates = [];
  for (const tab of tabs) {
    if (!tab.url) continue;
    const key = canonicalUrl(tab.url);
    if (seen.has(key)) {
      duplicates.push(tab.id);
    } else {
      seen.add(key);
    }
  }
  return duplicates;
}

export function groupTabsByDomain(tabs) {
  const groups = new Map();
  for (const tab of tabs) {
    let host = "other";
    try {
      host = new URL(tab.url).hostname.replace(/^www\./, "") || "other";
    } catch {
      host = "other";
    }
    if (!groups.has(host)) groups.set(host, []);
    groups.get(host).push(tab);
  }
  return [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
}

export function buildVaultSnapshot(name, tabs, now = Date.now()) {
  const cleanName = (name || "").trim();
  if (!cleanName) throw new Error("vault name is required");
  return {
    id: `v_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    createdAt: new Date(now).toISOString(),
    tabs: tabs
      .filter((t) => t.url && /^https?:|^file:/.test(t.url))
      .map((t) => ({ title: t.title || t.url, url: t.url }))
  };
}

export function validateImportPayload(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.vaults)) {
    throw new Error("expected JSON object with a 'vaults' array");
  }
  const clean = [];
  for (const v of raw.vaults) {
    if (!v || typeof v.name !== "string" || !Array.isArray(v.tabs)) {
      throw new Error("each vault requires 'name' and 'tabs'");
    }
    clean.push({
      id: typeof v.id === "string" ? v.id : `imp_${Math.random().toString(36).slice(2, 8)}`,
      name: v.name.trim(),
      createdAt: typeof v.createdAt === "string" ? v.createdAt : new Date().toISOString(),
      tabs: v.tabs
        .filter((t) => t && typeof t.url === "string" && /^https?:|^file:/.test(t.url))
        .map((t) => ({ title: String(t.title || t.url), url: t.url }))
    });
  }
  return clean;
}
