const MENU_ID = 'opsgenie-open-in-group';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Open alert in tab group',
    contexts: ['link', 'page'],
    documentUrlPatterns: [
      'https://*.opsgenie.com/*',
      'https://app.atlassian.com/*',
    ],
  });
});

// Returns the index at which to insert the new tab:
// - After the source tab if it's ungrouped.
// - After the last tab of the source tab's group if it's grouped.
async function getInsertIndex(sourceTab) {
  if (sourceTab.groupId === chrome.tabGroups.TAB_GROUP_ID_NONE) {
    return sourceTab.index + 1;
  }
  const allTabs = await chrome.tabs.query({ windowId: sourceTab.windowId });
  const groupTabs = allTabs.filter(t => t.groupId === sourceTab.groupId);
  const lastIndex = Math.max(...groupTabs.map(t => t.index));
  return lastIndex + 1;
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;

  const targetUrl = info.linkUrl ?? info.pageUrl;
  if (!targetUrl) return;

  let groupTitle    = 'OpsGenie Alert';
  let groupPriority = null;
  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: 'GET_ALERT_TITLE' });
    if (response?.title)    groupTitle    = response.title;
    if (response?.priority) groupPriority = response.priority;
  } catch {
    // Content script unavailable — use fallback title.
  }

  const insertIndex = await getInsertIndex(tab);

  const newTab = await chrome.tabs.create({
    url: targetUrl,
    active: true,
    windowId: tab.windowId,
    index: insertIndex,
  });

  const groupId = await chrome.tabs.group({ tabIds: [newTab.id] });
  await chrome.tabGroups.update(groupId, { title: groupTitle, color: priorityColor(groupPriority) });
});

// P1 → warm/red end, P5 → cool/blue end.
// Each level gets 3 distinct pleasing colors so groups within the same priority
// still look visually different from one another.
function priorityColor(priority) {
  // priority is the raw label from og-priority__label, e.g. "P2" or "P1".
  const match = (priority ?? '').match(/(\d)/);
  const p = match ? parseInt(match[1], 10) : 0;

  const palettes = {
    1: ['red', 'orange', 'pink'],
    2: ['orange', 'yellow', 'pink'],
    3: ['yellow', 'grey', 'green'],
    4: ['green', 'cyan', 'blue'],
    5: ['blue', 'purple', 'cyan'],
  };

  const pool = palettes[p] ?? ['blue', 'purple', 'grey', 'cyan', 'green'];
  return pool[Math.floor(Math.random() * pool.length)];
}
