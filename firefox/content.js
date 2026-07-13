let lastAlertTitle = null;
let lastPriority = null;

const PRIORITY_SELECTORS = [
  'b.og-priority__label',
  '.og-priority__label',
  '[class*="priority__label"]',
];

const TITLE_SELECTORS = [
  'b.og-alert-item__main__title-box__title',
  '.og-alert-item__main__title-box__title',
  '[class*="title-box__title"]',
  '[data-test-id="alert-message"]',
  '[data-testid="alert-message"]',
  '[class*="alertMessage"]',
  '[class*="AlertMessage"]',
  '[class*="alertTitle"]',
  '[class*="AlertTitle"]',
  '[class*="messageText"]',
  '[class*="MessageText"]',
  'td.message',
];

const NUMBER_SELECTORS = [
  '.og-alert-item__numbers',
  '[class*="alert-item__numbers"]',
];

function getText(el) {
  return (el?.innerText ?? el?.textContent ?? '').trim().replace(/\s+/g, ' ');
}

function findInAncestors(target, selectors, maxDepth = 12) {
  let el = target;
  for (let depth = 0; depth < maxDepth && el; depth++) {
    for (const sel of selectors) {
      const found = el.matches?.(sel) ? el : el.querySelector?.(sel);
      if (found) return found;
    }
    el = el.parentElement;
  }
  return null;
}

function extractAlertInfo(target) {
  const titleEl    = findInAncestors(target, TITLE_SELECTORS);
  const numberEl   = findInAncestors(target, NUMBER_SELECTORS);
  const priorityEl = findInAncestors(target, PRIORITY_SELECTORS);

  const title    = titleEl    ? getText(titleEl)    : null;
  const priority = priorityEl ? getText(priorityEl) : null; // e.g. "P2"

  let ticketId = null;
  if (numberEl) {
    const match = getText(numberEl).match(/#\d+/);
    if (match) ticketId = match[0];
  }

  let groupTitle = null;
  if (title && ticketId) groupTitle = `${ticketId} ${title}`;
  else if (title)        groupTitle = title;
  else if (ticketId)     groupTitle = ticketId;
  else {
    // Fallback: nearest anchor with a title-like child.
    let el = target;
    for (let depth = 0; depth < 8 && el; depth++) {
      if (el.tagName === 'A') {
        const child = el.querySelector('[class*="title-box__title"], [class*="alertTitle"], [class*="messageText"]');
        if (child) { groupTitle = getText(child); break; }
      }
      el = el.parentElement;
    }
  }

  return { title: groupTitle, priority };
}

document.addEventListener('contextmenu', (e) => {
  const info = extractAlertInfo(e.target);
  lastAlertTitle = info.title;
  lastPriority   = info.priority;
  console.debug('[OpsGenie Tab Grouper] captured:', lastAlertTitle, '| priority:', lastPriority, '| target:', e.target);
}, true);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_ALERT_TITLE') {
    sendResponse({ title: lastAlertTitle, priority: lastPriority });
  }
});
