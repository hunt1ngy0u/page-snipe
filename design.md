# DESIGN.md — Page Snipe

**Design source:** user-provided `chatgptui.zip` archive containing 485 ChatGPT UI reference screenshots.  
**Design intent:** borrow interaction patterns and visual principles from the supplied ChatGPT interface references; do not reproduce ChatGPT branding, logos, proprietary product identity, or unrelated chat-specific UI.

## 1. Design direction

Create a compact, calm, high-clarity Chrome extension popup. The interface should feel familiar to users of polished modern productivity software: restrained surfaces, clear hierarchy, subtle borders, generous spacing, crisp typography, and strong focus on one primary action.

The extension is a utility, not a dashboard. The popup should make the capture action immediately obvious and keep secondary controls quiet.

### Reference interpretation

The archive includes onboarding forms, chat surfaces, dialogs, menus, search panels, profile views, and confirmation states. The most relevant patterns for this extension are:

- Compact action surfaces and prompt/input hierarchy from the ChatGPT home and conversation UI references.
- Clear button hierarchy and restrained borders from onboarding and confirmation screens.
- Simple popover/menu behavior from dropdown and context-menu references.
- Toast/banner confirmation patterns from successful action and feedback screens.
- Light/dark surface treatment shown across the reference collection.

These references inform general UI patterns only. Do not recreate the ChatGPT chat composer, conversation layout, sidebar, GPT branding, or subscription elements.

## 2. Selected reference files

The source archive uses descriptive filenames. Relevant examples include:

- `ChatGPT UI/028-new-chat-home-view-with-a-centered-promp.webp` — centered, uncluttered primary interaction.
- `ChatGPT UI/029-chat-view-with-a-query-typed-into-the-ce.webp` — input/action hierarchy.
- `ChatGPT UI/031-completed-chat-response-with-action-butt.webp` — clear completed state and secondary actions.
- `ChatGPT UI/071-share-feedback-dialog-overlay-with-issue.webp` — restrained dialog treatment.
- `ChatGPT UI/075-chat-screen-showing-a-banner-notificatio.webp` — status banner treatment.
- `ChatGPT UI/081-chat-view-with-an-open-context-menu-for-.webp` — compact contextual menu.
- `ChatGPT UI/084-confirmation-dialog-to-delete-chat-with-.webp` — clear confirmation hierarchy.
- `ChatGPT UI/094-group-chat-view-with-a-confirmation-toas.webp` — lightweight toast feedback.
- `ChatGPT UI/192-plugin-directory-displaying-popular-and-.webp` — structured, scannable product controls.

The archive contains many more references; use the above as a starting set, not as an exhaustive visual specification.

## 3. UX principles

1. **Action first:** the primary capture action is the strongest visual element.
2. **Low cognitive load:** avoid multiple competing actions in the MVP.
3. **Clear state:** users should know whether capture is running, complete, or failed.
4. **Quiet chrome:** use subtle borders and surfaces rather than heavy cards and shadows.
5. **Predictability:** controls should look and behave like standard browser utility controls.
6. **Accessible by default:** visible focus, clear labels, adequate contrast, and no color-only status communication.
7. **Compact:** design for a narrow extension popup; avoid unnecessary scrolling.

## 4. Popup information architecture

### MVP layout

```text
┌──────────────────────────────────────┐
│  [App mark]  Page Snipe  [⋯]│
│                                      │
│  Capture the visible part of this tab│
│                                      │
│  ┌────────────────────────────────┐  │
│  │       [capture icon]            │  │
│  │       Capture visible area      │  │
│  │       Save as PNG               │  │
│  └────────────────────────────────┘  │
│                                      │
│  PNG                                  │
│  Captures are processed locally       │
│                                      │
│  [status / error feedback area]       │
└──────────────────────────────────────┘
```

Recommended content:
- Small product mark and concise product name.
- Optional overflow menu only if a real action exists (e.g. help/about); omit it if not needed.
- One sentence explaining that the visible tab area will be captured.
- One prominent primary button.
- Small format label (`PNG`) and privacy reassurance.
- Status feedback region that appears only when relevant.

Do not add fake controls for future features. Do not display full-page or selected-area options until implemented.

## 5. Popup dimensions and layout

- Target width: approximately 340–380 CSS px.
- Target height: approximately 250–320 CSS px depending on status content.
- Use a single-column layout.
- Outer padding: 16–20 px.
- Main vertical spacing: 12–16 px.
- Primary button height: 44–48 px.
- Avoid horizontal scrolling.
- Keep the primary action visible without scrolling.

The popup should adapt to Chrome's actual popup viewport and remain usable at browser zoom settings.

## 6. Visual tokens

Use these as initial tokens. Confirm them against the supplied references during implementation and keep them centralized as CSS variables.

### Color — light theme

| Token | Value | Usage |
|---|---|---|
| `--surface` | `#FFFFFF` | Main popup background |
| `--surface-muted` | `#F7F7F8` | Secondary surface / subtle panel |
| `--surface-hover` | `#F1F1F2` | Hover state |
| `--text-primary` | `#202123` | Main text |
| `--text-secondary` | `#6B6F76` | Supporting text |
| `--border-subtle` | `#E5E7EB` | Dividers and outlines |
| `--accent` | `#10A37F` | Primary action accent |
| `--accent-hover` | `#0E8F70` | Primary hover |
| `--focus-ring` | `#3B82F6` | Keyboard focus |
| `--success` | `#16865D` | Success state |
| `--danger` | `#C0392B` | Error state |

### Dark theme

| Token | Value | Usage |
|---|---|---|
| `--surface` | `#212121` | Main popup background |
| `--surface-muted` | `#2A2A2A` | Secondary surface |
| `--surface-hover` | `#343434` | Hover state |
| `--text-primary` | `#ECECEC` | Main text |
| `--text-secondary` | `#A1A1AA` | Supporting text |
| `--border-subtle` | `#3A3A3A` | Dividers and outlines |
| `--accent` | `#19C37D` | Primary action accent |
| `--accent-hover` | `#20A875` | Primary hover |
| `--focus-ring` | `#60A5FA` | Keyboard focus |
| `--success` | `#35A875` | Success state |
| `--danger` | `#F07167` | Error state |

Use `prefers-color-scheme` or the extension's chosen theme policy. Do not add a theme switch to the MVP unless requested. Verify text and control contrast in both themes.

### Typography

- Use the system UI font stack for speed and native feel.
- Product title: 14–15 px, semibold.
- Primary action: 14 px, semibold.
- Supporting text: 12–13 px, regular.
- Status text: 12–13 px.
- Line height: approximately 1.4–1.5.
- Avoid excessive font weights and all-caps labels.

Suggested stack:

```css
font-family:
  Inter,
  ui-sans-serif,
  system-ui,
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  sans-serif;
```

Do not download fonts at runtime. If Inter is not bundled, the system fallback must work.

### Shape, borders, and elevation

- Small controls: 8–10 px radius.
- Main action surface: 10–12 px radius.
- Status panel: 8–10 px radius.
- Border: 1 px solid subtle border.
- Shadows: none or extremely subtle; avoid floating dashboard-card styling.
- Icons: simple line icons, consistent 16–20 px size and stroke weight.

## 7. Component specification

### Header

- Left-aligned app mark and product name.
- Mark should be original and simple (e.g. a page outline with a crop frame).
- Do not use ChatGPT's logo or imitate its exact mark.
- Header height approximately 28–32 px.

### Primary capture button

- Full width.
- Height 46–48 px.
- Clear verb-first label: **Capture visible area**.
- Optional small camera/crop icon.
- Strong accent fill in the default state.
- Hover: slightly darker accent.
- Focus: visible 2 px focus ring with offset.
- Disabled/loading: prevent duplicate capture; show spinner and label such as “Capturing…”.
- Do not change the button's dimensions between states.

### Supporting privacy/format row

- Show `PNG` as a quiet format indicator.
- Supporting note: “Captured locally. Nothing is uploaded.”
- Do not imply a guarantee beyond the actual implementation; this statement is valid only while no remote transmission exists.

### Success feedback

- Use a small inline status or toast-like panel.
- Include a check icon and concise text: “Screenshot saved”.
- If available, show the filename in secondary text, truncated safely.
- Do not use a large modal for a simple successful download.
- Do not claim the file was saved until the download API confirms the download was initiated successfully.

### Error feedback

- Use a subtle error panel with icon and plain-language message.
- Example: “This page can't be captured. Try a regular website tab.”
- Avoid raw Chrome exception strings in the UI.
- Provide retry only when retry is meaningful and safe.

### Settings/overflow

Omit from MVP unless there is a real, supported setting. Later settings may include format, filename preference, or shortcut help.

## 8. Interaction states

| State | Button | Feedback |
|---|---|---|
| Idle | Enabled, “Capture visible area” | Privacy/PNG note |
| Capturing | Disabled, spinner, “Capturing…” | Optional “Taking screenshot” |
| Downloading | Disabled, spinner, “Saving…” | Optional “Preparing download” |
| Success | Enabled again | “Screenshot saved” |
| Error | Enabled again | Actionable error panel |

The UI must return to an operable state after both success and failure. Avoid a success state that disappears before the user can perceive it.

## 9. Interaction details

- Clicking the primary button starts one capture request.
- While capture is active, disable the button to prevent accidental duplicate requests.
- On success, display a concise confirmation.
- On error, show a plain-language message.
- The keyboard shortcut uses the same capture pipeline and error handling as the popup.
- If the popup is closed during capture, the background flow must not depend on the popup remaining open.
- Do not open a new tab or a large preview surface in the MVP.

## 10. Accessibility

- Use a native `<button>` for the primary action.
- Provide accessible name and status text.
- Use `aria-live="polite"` for non-urgent success/error status updates.
- Preserve visible focus indicators.
- Ensure keyboard activation with Enter/Space.
- Do not convey success/error only through green/red color.
- Respect `prefers-reduced-motion`.
- Maintain readable contrast for text and interactive controls.

## 11. Responsive and browser behavior

- Popup is a constrained viewport; do not assume a full desktop canvas.
- Test at common browser zoom settings.
- Avoid fixed widths that cause overflow on smaller popup sizes.
- Keep text wrapping intentional and filenames truncated with an accessible full label if needed.
- Ensure the popup does not rely on hover to reveal essential controls.

## 12. Future feature design constraints

### Selected-area capture (future)

- Use a full-viewport selection overlay with clear dimming outside the selection.
- Provide visible crosshair/selection bounds and dimensions.
- Support Escape to cancel and Enter to confirm where appropriate.
- Ensure coordinates account for device pixel ratio and browser zoom.
- Do not build this UI until the feature is approved and implemented.

### Full-page capture (future)

- Present a clear “Full page” mode only after the capture/stitching algorithm is reliable.
- Explain that dynamic pages or infinite scroll may not capture perfectly.
- Provide progress and cancellation if the operation is multi-step.
- Account for sticky/fixed elements, lazy-loaded content, and capture throttling.

### Preview and annotation (future)

- Use a dedicated extension page rather than forcing a complex editor into the popup.
- Keep local-only behavior unless cloud processing is explicitly approved.
- Add undo/cancel behavior and clear export controls.

## 13. Design QA checklist

- [ ] Popup has one clear primary action.
- [ ] Primary action is visible without scrolling.
- [ ] Layout fits the target popup width.
- [ ] Light and dark themes are legible.
- [ ] Hover, focus, disabled, loading, success, and error states are defined.
- [ ] Keyboard navigation works.
- [ ] Status messages are announced accessibly.
- [ ] No unimplemented feature is presented as functional.
- [ ] No ChatGPT logo, brand mark, or chat-specific layout is copied.
- [ ] UI remains usable at common browser zoom levels.

## 14. Page Snipe implementation notes

### Brand mark

The original Page Snipe mark is a compact document outline with four crop-frame corners and a centered focus point. It is rendered in a restrained teal/green treatment and exported as PNG assets at 16, 32, 48, and 128 px for the extension manifest and popup header. It does not reuse ChatGPT branding.

### Open-source UI dependencies

- **Icons:** `lucide-react` (ISC License). Use only named icons required by the popup (`Camera`, `CheckCircle2`, `CircleAlert`, `LoaderCircle`, and `LockKeyhole`) so unused icons are tree-shaken.
- **UI primitives:** native HTML controls and custom CSS are used for the MVP. The only interactive control is a single semantic button, so a component framework would add weight without improving accessibility or behavior.
- **Future complex controls:** Radix Primitives (MIT License) is the preferred candidate for future accessible menus, dialogs, or popovers. It is not included as an unused runtime dependency in v0.1.0.
