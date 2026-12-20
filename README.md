# Page Snipe

A privacy-first Chrome extension that captures the **visible viewport** of the active tab and saves it as a PNG. Captures are user-initiated and remain local to the browser.

## Features

- One-click visible viewport capture.
- PNG download with a sanitized hostname and local timestamp.
- Keyboard shortcut: `Ctrl+Shift+S` (`Command+Shift+S` on macOS). Change it at `chrome://extensions/shortcuts` if Chrome reports a conflict.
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
- `downloads`: save the PNG using Chrome's download manager.
- `offscreen`: create a local Blob URL in a DOM-capable context so the service worker can pass the PNG to Chrome's download manager.

No host permissions, `tabs`, `scripting`, or storage permission is requested. Chrome 116 or newer is required.

## UI and icon libraries

- [Lucide React](https://lucide.dev/guide/react/) — ISC-licensed, tree-shakeable SVG icon components. Only the few icons used by the popup are bundled.
- The MVP uses native HTML controls and a small custom CSS layer rather than shipping a component framework for a single button. [Radix Primitives](https://www.radix-ui.com/primitives) (MIT) is the preferred option if a future feature introduces complex accessible menus, dialogs, or popovers; it is intentionally not added as an unused dependency.

## Scope

This release captures only the visible viewport. Full-page capture, selected-area capture, JPEG, history, and cloud features are not implemented.
