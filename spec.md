# SPEC.md — Page Snipe

**Status:** Draft / implementation baseline  
**Product:** Page Snipe  
**Platform:** Google Chrome Extension, Manifest V3  
**Initial release target:** `0.1.0`  
**Primary outcome:** Capture the visible browser viewport and save it locally as a PNG.

## 1. Overview

Page Snipe is a lightweight, privacy-first Chrome extension for capturing the currently visible area of the active tab. The first version focuses on a fast and dependable single-action workflow.

The extension must not require an account, backend, or external image service. Captures are user-initiated and remain local to the user's browser/device.

## 2. Goals

1. Capture the visible viewport of a supported active tab.
2. Save the capture as a PNG through Chrome's download mechanism.
3. Provide clear progress, success, and error feedback.
4. Offer a keyboard shortcut.
5. Request the minimum permissions necessary.
6. Establish modular boundaries for future capture modes.

## 3. Non-goals for v0.1.x

- Full document/page screenshot.
- Selected-area capture.
- Scrolling capture or stitching.
- JPEG output or quality controls.
- Image annotation/editing.
- Screenshot history, cloud storage, accounts, sync, or sharing.
- OCR, AI processing, analytics, telemetry, or remote APIs.
- Browser support beyond Chrome.

## 4. Personas and primary use case

**Primary user:** someone who needs to save the current visual state of a website for reference, documentation, bug reporting, or personal use.

**Primary use case:**
1. User navigates to a website.
2. User invokes the extension from the toolbar or keyboard shortcut.
3. User triggers visible capture.
4. Extension captures the visible viewport.
5. Browser downloads a PNG with a useful filename.
6. User receives clear confirmation or an actionable error.

## 5. Functional requirements

### FR-01 — Open popup

- Clicking the extension action opens the popup.
- Popup displays the product name/mark and the primary capture action.
- Popup fits Chrome's extension popup dimensions and does not require scrolling for the primary action.

**Acceptance:** popup opens without console/runtime errors and the primary action is visible.

### FR-02 — Capture visible viewport

- The extension captures the currently visible viewport of the active tab.
- Capture must be initiated by an explicit user action.
- The capture uses `chrome.tabs.captureVisibleTab`.
- The capture is not represented as a full-page screenshot.
- Capture failures are caught and surfaced as a user-friendly message.

**Acceptance:** on a normal supported website, the output image visually matches the visible tab at capture time and has the expected screenshot pixel dimensions.

### FR-03 — Download PNG

- Successful capture is saved as a PNG.
- Download is initiated through `chrome.downloads.download` or a documented equivalent compatible with the chosen architecture.
- Filename is sanitized and deterministic enough to avoid confusing output.
- No full URL query string or fragment is included in the filename.

**Suggested filename pattern:**

`page-snipe_<hostname>_<YYYY-MM-DD_HH-mm-ss>.png`

The hostname and timestamp must be sanitized. If hostname is unavailable, use `page` as the hostname segment.

**Acceptance:** a valid PNG appears in the user's Downloads folder and opens in a standard image viewer.

### FR-04 — Capture state feedback

The UI must represent these states:

- `idle`
- `capturing`
- `processing` (only if processing exists in the implementation)
- `downloading`
- `success`
- `error`

The UI must prevent accidental duplicate activation while a capture is in progress, unless the implementation explicitly supports a safe queue.

**Acceptance:** user sees immediate progress feedback and a clear final state. No false success message is shown before download initiation succeeds.

### FR-05 — Keyboard shortcut

- Provide a default shortcut for visible capture using the Manifest V3 `commands` API.
- Suggested default: `Ctrl+Shift+S` (Chrome may reserve or override shortcuts; users can change it in Chrome's extension shortcuts settings).
- Shortcut handler must follow the same validation and capture flow as the popup.

**Acceptance:** shortcut triggers capture on a supported active tab, and errors are handled consistently.

### FR-06 — Unsupported/restricted pages

- Detect or handle capture failure for Chrome internal pages and protected surfaces.
- Explain that the current page cannot be captured.
- Do not request broader permissions as a workaround for browser-restricted pages.

**Acceptance:** unsupported pages do not crash the extension and produce a clear message.

### FR-07 — Privacy

- Do not send screenshots, page content, or page metadata to external services.
- Do not capture automatically.
- Do not persist screenshot history in v0.1.x.
- Do not add analytics or telemetry.

**Acceptance:** no network requests are made by the extension as part of capture or download.

## 6. UX requirements

- One obvious primary action: **Capture visible area**.
- Keep the popup focused; avoid settings-heavy UI in the MVP.
- Show a progress indicator during capture/download.
- Show success feedback without requiring the user to understand technical details.
- Show actionable errors, for example: “This page can't be captured. Try a regular website tab.”
- Controls must have accessible names and visible keyboard focus.
- Avoid decorative UI that competes with the capture action.

Detailed visual rules live in `design.md`.

## 7. System architecture

### 7.1 Logical components

1. **Popup UI (React):** user interaction and capture status.
2. **Background service worker:** request coordination, active-tab lookup, Chrome API orchestration.
3. **Capture service/adapter:** calls `captureVisibleTab` and normalizes errors.
4. **Download service:** creates a safe filename and starts the download.
5. **Offscreen download helper:** creates a temporary Blob URL from the captured PNG so the service worker can invoke Chrome Downloads without DOM APIs.
6. **Content script (not in MVP):** reserved for future DOM interaction such as selected-area overlay.

### 7.2 MVP data flow

`User action → Popup/command → Background worker → Active tab validation → captureVisibleTab → PNG Data URL → Offscreen Blob URL → Download manager → User feedback`

For the MVP, avoid decoding/re-encoding an already valid PNG unless necessary. This reduces memory use and avoids an unnecessary Canvas path.

### 7.3 Chrome lifecycle constraints

- Manifest V3 service workers are event-driven and may be suspended.
- Do not rely on persistent in-memory state.
- `captureVisibleTab` captures the visible viewport only.
- Chrome imposes a capture rate limit; do not exceed two capture calls per second.
- Some pages are not capturable due to Chrome restrictions.
- DOM, Canvas, and Blob URL operations must run in a DOM-capable context, not in the service worker.

## 8. Permissions

Initial permission proposal:

```json
{
  "permissions": [
    "activeTab",
    "downloads",
    "offscreen"
  ]
}
```

- `activeTab`: temporary access associated with a user gesture, used for the active tab capture workflow.
- `downloads`: save the resulting image using Chrome's download manager.
- `offscreen`: create and revoke a local Blob URL for the captured PNG because the service worker cannot use DOM APIs or create object URLs.

Do not add `tabs`, `scripting`, `storage`, or host permissions to the MVP without a concrete requirement and documented justification. The `offscreen` permission is required only to create and revoke a local Blob URL for downloads from the service worker.

## 9. Message/API contracts

Use a discriminated union for extension messages. Validate incoming data at runtime; TypeScript types alone do not validate messages crossing extension contexts.

Suggested initial contract:

```typescript
export type CaptureFormat = "png";

export type CaptureRequest = {
  type: "CAPTURE_VISIBLE";
  requestId: string;
  format: CaptureFormat;
};

export type CaptureSuccess = {
  type: "CAPTURE_SUCCESS";
  requestId: string;
  downloadId: number;
};

export type CaptureFailure = {
  type: "CAPTURE_FAILURE";
  requestId: string;
  error: {
    code:
      | "NO_ACTIVE_TAB"
      | "UNSUPPORTED_PAGE"
      | "CAPTURE_FAILED"
      | "DOWNLOAD_FAILED"
      | "UNKNOWN";
    message: string;
  };
};
```

The exact transport may use `chrome.runtime.sendMessage` or a command event, but the behavior and error codes should remain consistent. The offscreen helper receives the PNG data URL and returns a temporary Blob URL; the background revokes it after the download completes or after a bounded cleanup timeout. Do not pass huge image payloads through multiple contexts unless required.

## 10. Domain model

```typescript
export type CaptureStatus =
  | "idle"
  | "capturing"
  | "downloading"
  | "success"
  | "error";

export interface CaptureResult {
  requestId: string;
  downloadId: number;
  filename: string;
  capturedAt: string;
}

export interface CaptureError {
  code:
    | "NO_ACTIVE_TAB"
    | "UNSUPPORTED_PAGE"
    | "CAPTURE_FAILED"
    | "DOWNLOAD_FAILED"
    | "UNKNOWN";
  userMessage: string;
}
```

Do not persist screenshot bytes or capture history in v0.1.x.

## 11. Filename rules

- Use hostname, not the full URL.
- Remove path separators, control characters, reserved filesystem characters, and repeated whitespace.
- Limit hostname/title-derived segments to a reasonable length.
- Use local capture time in a stable sortable format.
- Avoid query strings and URL fragments because they may contain sensitive values.
- Ensure `.png` extension matches the actual image MIME type.
- If metadata cannot be read, use a safe generic basename.

## 12. Error handling

| Code | Trigger | User-facing behavior |
|---|---|---|
| `NO_ACTIVE_TAB` | No active tab/window | “No active tab is available.” |
| `UNSUPPORTED_PAGE` | Restricted/internal page | “This page can't be captured. Try a regular website tab.” |
| `CAPTURE_FAILED` | Chrome capture API rejects/fails | “Screenshot failed. Please try again.” |
| `DOWNLOAD_FAILED` | Download cannot be started | “The screenshot was captured, but couldn't be downloaded.” |
| `UNKNOWN` | Unexpected failure | “Something went wrong. Please try again.” |

Log only diagnostic error codes and non-sensitive context. Never log screenshot data or page content.

## 13. Non-functional requirements

### Performance
- Popup should render quickly and remain responsive.
- Avoid unnecessary image decoding/re-encoding in the MVP.
- Avoid retaining large Data URLs longer than required.
- Prevent duplicate capture requests while a request is active.

### Reliability
- Catch Chrome API failures.
- Handle missing tab/window information.
- Handle restricted pages.
- Ensure UI exits the loading state on both success and failure.
- Keep service worker stateless where possible.

### Privacy and security
- Local-only processing and downloads.
- User-initiated capture only.
- Least-privilege permissions.
- No remote scripts or runtime code loading.
- Sanitize filenames.
- Validate message payloads.

### Accessibility
- Semantic buttons and labels.
- Visible focus states.
- Keyboard-operable primary action.
- Status messages exposed to assistive technology (e.g. `aria-live`).

### Maintainability
- Strict TypeScript.
- Modular services and adapters.
- Tests for pure functions and message validation.
- Documented permission rationale.

## 14. Testing strategy

### Unit tests
- Filename sanitization.
- Filename generation.
- Message payload validation.
- Capture error normalization.
- State transitions.
- Download option construction.

### Integration tests
- Popup-to-background request/response.
- Capture API adapter with mocked Chrome APIs.
- Download service behavior and failures.

### Manual Chrome smoke tests
1. Load unpacked extension.
2. Open a normal HTTPS website.
3. Capture using popup.
4. Verify downloaded PNG dimensions and visual fidelity.
5. Capture using keyboard shortcut.
6. Attempt capture on a restricted page and verify a clear error.
7. Capture repeatedly and verify no duplicate/rate-limit issues.
8. Inspect extension console and service worker logs for unhandled errors.

## 15. Acceptance criteria for v0.1.0

- [ ] Extension loads in Chrome with Manifest V3.
- [ ] Popup opens and presents one clear primary capture action.
- [ ] Visible viewport capture works on supported pages.
- [ ] PNG downloads locally.
- [ ] Filename is sanitized and includes a useful timestamp/hostname.
- [ ] Loading, success, and error states are implemented.
- [ ] Keyboard shortcut invokes the same capture workflow.
- [ ] Unsupported pages fail gracefully.
- [ ] No screenshot or page data is sent to a remote server.
- [ ] Only justified permissions are declared.
- [ ] Typecheck, lint, tests, and production build pass.
- [ ] Manual smoke test is documented.

## 16. Roadmap

| Release | Scope | Version type |
|---|---|---|
| v0.1.0 | Visible viewport PNG capture, popup, shortcut, download | Initial |
| v0.2.0 | Selected-area capture | Minor |
| v0.3.0 | JPEG export and quality setting | Minor |
| v0.4.0 | Full-page capture and stitching | Minor |
| v0.5.0 | Optional preview and lightweight history (only with privacy review) | Minor |
| v1.0.0 | Stable, documented public product contract | Major milestone |

Roadmap entries are proposals, not authorization to implement. Confirm scope and acceptance criteria before starting each phase.

## 17. Open decisions

- Final product name and visual identity.
- Whether shortcut default should be `Ctrl+Shift+S` or left for user configuration.
- Whether popup closes after initiating capture or remains open to show success.
- Exact filename separator and timestamp timezone policy.
- Whether a future preview flow should use a dedicated extension page; the current Offscreen Document is only a temporary Blob URL helper.

Resolve decisions before they materially affect implementation. Do not block MVP on decisions that can safely use the defaults described above.
