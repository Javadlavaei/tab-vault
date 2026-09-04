export function fuzzyScore(query, target) {
  const q = (query || "").trim().toLowerCase();
  const t = (target || "").toLowerCase();
  if (!q) return 1;
  if (!t) return -1;

  const exactIdx = t.indexOf(q);
  if (exactIdx !== -1) {
    const boundaryBonus = exactIdx === 0 || /[\s/_.-]/.test(t[exactIdx - 1]) ? 30 : 0;
    return 100 + boundaryBonus - exactIdx * 0.5 - (t.length - q.length) * 0.05;
  }

  let qi = 0;
  let score = 0;
  let streak = 0;
  let lastMatch = -2;

  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      streak = ti === lastMatch + 1 ? streak + 1 : 1;
      const boundary = ti === 0 || /[\s/_.-]/.test(t[ti - 1]) ? 8 : 0;
      score += 10 + streak * 4 + boundary;
      lastMatch = ti;
      qi += 1;
    } else {
      score -= 0.4;
    }
  }

  return qi === q.length ? score : -1;
}

export function filterByHost(tabs, host) {
  const h = (host || "").trim().toLowerCase();
  if (!h) return [...tabs];
  return tabs.filter((tab) => {
    try {
      return new URL(tab.url).hostname.toLowerCase().includes(h);
    } catch {
      return false;
    }
  });
}

export function rankTabs(tabs, query) {
  const q = (query || "").trim();
  if (!q) return [...tabs];
  const scored = [];
  for (const tab of tabs) {
    const titleScore = fuzzyScore(q, tab.title || "");
    const urlScore = fuzzyScore(q, tab.url || "");
    const best = Math.max(titleScore * 1.2, urlScore);
    if (best > 0) {
      scored.push({ tab, score: best });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.tab);
}
