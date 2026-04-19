// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Powered by WAB — Web Agent Bridge v2.5
// Fair browsing · Scam protection · Price intelligence
// https://www.webagentbridge.com | @wab/sdk
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const WAB_API = 'https://api.webagentbridge.com/v1';

// Scan every URL before navigation
chrome.webNavigation.onBeforeNavigate.addListener(async ({ url, tabId }) => {
  if (!url.startsWith('http')) return;

  try {
    const { apiKey } = await chrome.storage.sync.get('apiKey');
    if (!apiKey) return;

    const res = await fetch(`${WAB_API}/shield/scan`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-WAB-SDK': '2.5.0',
        'X-WAB-Source': 'extension',
      },
      body: JSON.stringify({ url }),
    });

    const result = await res.json();

    if (result.status === 'CRITICAL') {
      // Block navigation and show warning
      chrome.tabs.update(tabId, {
        url: chrome.runtime.getURL(`blocked.html?url=${encodeURIComponent(url)}&reason=${encodeURIComponent(result.verdict)}`),
      });
    }

    // Update badge with risk score
    const color = result.status === 'SAFE' ? '#22c55e' : result.status === 'WARNING' ? '#f59e0b' : '#ef4444';
    chrome.action.setBadgeBackgroundColor({ color, tabId });
    chrome.action.setBadgeText({ text: result.status === 'SAFE' ? '✓' : '!', tabId });

  } catch (err) {
    console.error('WAB Shield error:', err);
  }
});

// Listen for fairness check requests from content scripts
chrome.runtime.onMessage.addListener(async (msg, sender, sendResponse) => {
  if (msg.type === 'WAB_FAIRNESS_CHECK') {
    const { apiKey } = await chrome.storage.sync.get('apiKey');
    const res = await fetch(`${WAB_API}/fairness/check`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform: msg.platform }),
    });
    sendResponse(await res.json());
  }
  return true;
});
