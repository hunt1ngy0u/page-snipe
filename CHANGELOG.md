# Changelog

## [Unreleased]
### Added
- JPEG export option alongside PNG for both visible-viewport and selected-area captures (`.jpg` filename extension).
- Configurable JPEG quality slider (`10%–100%`, default `90%`) in the popup UI, persisted locally via `chrome.storage.local` and respected by keyboard shortcuts.
- Selected-area PNG capture with an on-demand Shadow DOM drag-to-select overlay, live dimension badge, and `Escape` to cancel.
- Offscreen canvas cropping service (`calculateCropBounds`) scaling accurately for `devicePixelRatio` and browser zoom.
- Keyboard shortcut `Ctrl+Shift+X` (`Command+Shift+X` on macOS) for selected-area capture.
- Secondary **Capture selected area** action in the popup UI that closes the popup once selection begins.
- Optional mode suffix in screenshot filenames (`page-snipe_<hostname>_area_<timestamp>.png` for area captures).
- Initial Page Snipe Chrome extension implementation for visible viewport PNG capture.
- Popup capture feedback, keyboard shortcut, local downloads, and generated app icons.

### Changed
- Added `storage` permission to persist the user's format and JPEG quality preferences locally.
- Added `scripting` permission (paired with `activeTab`, no host permissions) solely to inject the selection overlay on explicit user action.
- Synchronized extension version to `0.3.0` across `package.json`, `public/manifest.json`, and the popup header.

### Fixed
- Corrected Chrome runtime messaging and offscreen context typing.
- Added test DOM cleanup between Vitest cases and included the test setup in TypeScript checks.
- Replaced control-character regex with explicit filename character sanitization to satisfy ESLint.
