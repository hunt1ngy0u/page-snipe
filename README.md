# Page Snipe

A privacy-first Chrome extension that captures the **visible viewport** or a **selected area** of the active tab and saves it locally as a **PNG** or **JPEG**. Captures are user-initiated and remain local to the browser.

## Features

- One-click visible viewport capture.
- Selected-area capture with an isolated drag-to-select overlay, live dimension badge, and `Escape` to cancel.
- **PNG** and **JPEG** export with an adjustable JPEG quality slider (`10%–100%`, default `90%`) saved locally.
- Automatic filenames with sanitized hostname, local timestamp, `_area_` suffix for selected-area captures, and `.png` or `.jpg` extension.
- Keyboard shortcuts (change them at `chrome://extensions/shortcuts` if Chrome reports a conflict):
  - Visible viewport: `Ctrl+Shift+S` (`Command+Shift+S` on macOS).
  - Selected area: `Ctrl+Shift+X` (`Command+Shift+X` on macOS).
- Light and dark appearance follows the operating system.
- Clear success and unsupported-page feedback.
- No account, backend, analytics, or screenshot upload.

## Development

Requirements: Node.js 20+ and pnpm 10+.

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Load the unpacked extension from the generated `dist/` directory at `chrome://extensions` with Developer mode enabled.

## Permissions

- `activeTab`: temporary access to the tab following the user's explicit extension action or shortcut.
- `scripting`: inject the area-selection overlay on demand when the user chooses selected-area capture.
- `downloads`: save the PNG or JPEG using Chrome's download manager.
- `offscreen`: crop selected-area captures, encode JPEG when selected, and create local Blob URLs in a DOM-capable context so the service worker can pass the image to Chrome's download manager.
- `storage`: persist the user's preferred image format (`png` / `jpeg`) and JPEG quality locally via `chrome.storage.local`.

No host permissions or `tabs` permission are requested. Chrome 116 or newer is required.

## UI and icon libraries

- [Lucide React](https://lucide.dev/guide/react/) — ISC-licensed, tree-shakeable SVG icon components. Only the few icons used by the popup are bundled.
- The extension uses native HTML controls and a small custom CSS layer rather than shipping a component framework for a compact utility popup. [Radix Primitives](https://www.radix-ui.com/primitives) (MIT) is the preferred option if a future feature introduces complex accessible menus, dialogs, or popovers; it is intentionally not added as an unused dependency.

## Scope

This release supports visible viewport capture and selected-area capture in PNG or JPEG format. Full-page capture, history, and cloud features are not implemented.
