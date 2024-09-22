async function refreshBadge() {
  const tabs = await chrome.tabs.query({});
  const text = tabs.length > 0 ? String(tabs.length) : "";
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: "#4f46e5" });
}

chrome.runtime.onInstalled.addListener(refreshBadge);
chrome.runtime.onStartup.addListener(refreshBadge);
chrome.tabs.onCreated.addListener(refreshBadge);
chrome.tabs.onRemoved.addListener(() => setTimeout(refreshBadge, 60));
