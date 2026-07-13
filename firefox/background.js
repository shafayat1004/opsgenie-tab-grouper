const MENU_ID = 'opsgenie-open-in-group';

browser.contextMenus.create({
  id: MENU_ID,
  title: 'Open alert in tab group',
  contexts: ['link', 'page'],
  documentUrlPatterns: [
    'https://*.opsgenie.com/*',
    'https://app.atlassian.com/*',
  ],
});

// Returns the index at which to insert the new tab:
// - After the source tab if ungrouped.
// - After the last tab of the source group if grouped.
async function getInsertIndex(sourceTab) {
  const groupId = sourceTab.groupId ?? -1;
  if (groupId === -1) {
    return sourceTab.index + 1;
  }
  const allTabs = await browser.tabs.query({ windowId: sourceTab.windowId });
  const groupTabs = allTabs.filter(t => t.groupId === groupId);
  const lastIndex = Math.max(...groupTabs.map(t => t.index));
  return lastIndex + 1;
}

browser.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;

  const targetUrl = info.linkUrl ?? info.pageUrl;
  if (!targetUrl) return;

  let groupTitle    = 'OpsGenie Alert';
  let groupPriority = null;
  try {
    const response = await browser.tabs.sendMessage(tab.id, { type: 'GET_ALERT_TITLE' });
    if (response?.title)    groupTitle    = response.title;
    if (response?.priority) groupPriority = response.priority;
  } catch {
    // Content script unavailable — use fallback title.
  }

  const insertIndex = await getInsertIndex(tab);

  const newTab = await browser.tabs.create({
    url: targetUrl,
    active: true,
    windowId: tab.windowId,
    index: insertIndex,
  });

  // Tab groups require Firefox 131+. Gracefully skip if unavailable.
  try {
    const groupId = await browser.tabs.group({ tabIds: [newTab.id] });
    await browser.tabGroups.update(groupId, { title: groupTitle, color: priorityColor(groupPriority) });
  } catch (e) {
    console.warn('[OpsGenie Tab Grouper] Tab groups not available:', e.message);
  }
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
