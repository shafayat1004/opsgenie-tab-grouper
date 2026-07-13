# OpsGenie Alert Tab Grouper

A browser extension for **Edge/Chrome** and **Firefox** that lets you right-click any OpsGenie alert and open it in a new tab group named after the alert, with a color that reflects its priority level.

## Features

- Right-click an alert in the OpsGenie list to open it in a named tab group
- Tab group is titled with the ticket ID and full alert message (e.g. `#75076 [P2] [Triggered] CPU usage exceeded threshold on web-server-01`)
- Group color is automatically chosen based on priority, with variation so multiple P-level groups are visually distinct from each other
- New group is placed immediately after your current tab (or after your current tab group if you are already inside one)

## Priority Color Legend

| Priority | Color palette (random pick each time) |
|----------|---------------------------------------|
| P1       | Red, Orange, Pink                     |
| P2       | Orange, Yellow, Pink                  |
| P3       | Yellow, Grey, Green                   |
| P4       | Green, Cyan, Blue                     |
| P5       | Blue, Purple, Cyan                    |

## Installation

### Edge / Chrome

1. Download or clone this repository
2. Go to `edge://extensions` (Edge) or `chrome://extensions` (Chrome)
3. Enable **Developer mode**
4. Click **Load unpacked** and select the `edge/` folder

To share with teammates: zip the contents of `edge/` and they can load it the same way.

### Firefox

> Requires Firefox 131 or later (tab groups support).

**Temporary install (dev/testing):**

1. Go to `about:debugging` > **This Firefox**
2. Click **Load Temporary Add-on**
3. Select `firefox/manifest.json`

Note: temporary installs are removed when Firefox restarts. For a persistent install you need to either sign the extension via [addons.mozilla.org](https://addons.mozilla.org) or use Firefox Developer Edition / Nightly with `xpinstall.signatures.required` set to `false` in `about:config`.

## Usage

1. Open your OpsGenie alert list
2. Right-click any alert row or alert title link
3. Select **Open alert in tab group**

The alert opens in a new tab placed directly after your current position, inside a color-coded named group.

## Repository Structure

```
edge/               Edge and Chrome extension (Manifest V3)
  manifest.json
  background.js     Service worker — context menu, tab creation, grouping
  content.js        Page script — extracts alert title and priority from the DOM
  icons/

firefox/            Firefox extension (Manifest V2)
  manifest.json
  background.js     Persistent background page — same logic, browser.* APIs
  content.js        Identical to Edge version (Firefox ships a chrome.* shim)
  icons/
```

## How It Works

The content script listens for `contextmenu` events and reads the alert title from `b.og-alert-item__main__title-box__title` and the priority from `b.og-priority__label` directly in the OpsGenie DOM. These values are sent to the background script on demand, which then opens the URL, creates a tab group, and names and colors it accordingly.

## License

MIT
