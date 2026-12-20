# AGENT.md — Page Snipe

> Operating contract for AI coding agents and human contributors.
> This document is authoritative for repository workflow, engineering standards, Git discipline, and release/versioning.

## 1. Product context

Build a privacy-first Chrome extension that captures the currently visible browser viewport and saves it locally. The first release is deliberately narrow: reliable visible-area PNG capture. The architecture must leave room for selected-area capture, JPEG export, and full-page capture without prematurely implementing them.

### Product principles

1. **Local-first:** screenshots are processed and saved locally. Do not upload page content or screenshots to a remote service.
2. **User-initiated:** never capture automatically or in the background without an explicit user action.
3. **Least privilege:** request only permissions required by the current feature.
4. **Small, dependable MVP:** prioritize correctness, clear feedback, and predictable downloads over feature count.
5. **Modular boundaries:** separate browser integration, capture orchestration, image processing, UI, and downloading.
6. **Accessible UI:** keyboard-operable controls, visible focus, semantic labels, and sufficient contrast.
7. **No speculative implementation:** do not add dependencies, permissions, storage, analytics, or remote services without a documented need.

## 2. Source-of-truth documents

Before changing code, read:

- `AGENT.md` — this file; contribution, Git, versioning, and quality rules.
- `spec.md` — functional requirements, architecture, contracts, non-functional requirements, acceptance criteria.
- `design.md` — UI direction and design tokens derived from the supplied ChatGPT UI reference archive.

If code and docs conflict, do not silently guess. Identify the conflict and update the relevant document in the same change, or ask for a decision if it changes product scope or user experience.

## 3. MVP scope and non-goals

### In scope

- Chrome Extension Manifest V3.
- Visible viewport screenshot of the active tab.
- PNG output and local download.
- Popup UI with idle, capturing, success, and error states.
- Sensible automatic filename.
- Keyboard shortcut for visible capture.
- Permission and unsupported-page handling.
- Unit tests for pure logic and browser API adapters where practical.

### Out of scope until explicitly approved

- Full-page capture and image stitching.
- Selected-area capture and selection overlay.
- JPEG quality controls.
- Screenshot history or persistent screenshot storage.
- Cloud sync, accounts, authentication, analytics, remote APIs.
- Annotation/editor, OCR, image upload, sharing links.
- Firefox/Edge support unless separately scoped.

Do not expose controls for features that are not implemented. A disabled “coming soon” control is acceptable only if the design/spec explicitly calls for it.

## 4. Technical guardrails

### Platform and stack

- Chrome Extension Manifest V3.
- TypeScript with strict type checking.
- React for popup UI.
- Vite for bundling.
- Chrome Extensions APIs for tab capture and downloads.
- Canvas/Blob URL APIs only in a DOM-capable context (popup or Offscreen Document), never directly in the service worker.
- Vitest for unit tests; Playwright or a documented manual Chrome test plan for end-to-end verification.
- Use the package manager and lockfile already present in the repository. If none exists, use `pnpm` and commit `pnpm-lock.yaml`.

Do not assume a specific folder layout if the repository already has a coherent one. Prefer adapting the existing structure over a wholesale rewrite.

### Architecture boundaries

- **Popup/UI:** renders controls and user-facing state; does not own long-running capture logic.
- **Background service worker:** coordinates requests and calls permitted Chrome APIs; must tolerate suspension/restart.
- **Capture adapter/service:** validates active tab and calls `chrome.tabs.captureVisibleTab`.
- **Image/download preparation:** Offscreen Document converts the captured PNG Data URL into a temporary Blob URL for the Downloads API; DOM/Canvas/Blob URL operations must remain outside the service worker.
- **Download service:** initiates downloads and handles download failures.
- **Content script:** not required for visible viewport capture. Add only when a feature truly requires DOM interaction (for example, selected-area selection UI).

### Chrome API and lifecycle rules

- Use `activeTab` for temporary access following an eligible user gesture; do not default to broad host permissions.
- Request `downloads` only because the MVP saves a file through the Downloads API.
- Request `offscreen` only because the service worker cannot create Blob URLs; the offscreen document creates a local object URL for the PNG and revokes it after download completion. Minimum Chrome version is 116 for the `runtime.getContexts` lifecycle check.
- Do not request `tabs`, `scripting`, `storage`, or `<all_urls>` unless an accepted feature needs them and the permission rationale is documented. The MVP may request `offscreen` solely for local Blob URL creation and cleanup as documented above.
- `chrome.tabs.captureVisibleTab()` captures the visible viewport, not the full document.
- Respect Chrome capture throttling (maximum two calls per second).
- Browser-internal pages and certain protected pages cannot be captured; handle these as expected user-facing errors.
- Service workers can be suspended. Do not rely on in-memory global state to preserve a multi-step workflow.
- Do not put `document`, `window`, `Image`, or Canvas operations in the service worker.
- Keep message payloads small where possible. Avoid repeatedly copying large base64 image strings.
- Never use remote hosted code, `eval`, `new Function`, or dynamically downloaded executable code.

## 5. Required implementation workflow

For every code change, follow this sequence.

### Step 1 — Understand

1. Read this file and the relevant sections of `spec.md` and `design.md`.
2. Inspect the current implementation and tests before editing.
3. Identify the exact requirement or bug being addressed.
4. Identify affected modules, API contracts, permissions, and user-visible states.
5. Check the current branch and working tree:
   - `git status --short --branch`
   - `git log -5 --oneline`
6. Do not overwrite unrelated user changes. If the working tree is dirty, inspect and preserve existing work.

### Step 2 — Plan

1. Write a short implementation plan in the task notes or PR description.
2. Prefer the smallest cohesive change.
3. Identify tests to add or update.
4. Identify whether docs, permissions, dependencies, or version numbers must change.
5. If scope is unclear or a change alters public behavior, stop and ask rather than inventing product requirements.

### Step 3 — Implement

1. Keep changes focused and modular.
2. Use strict TypeScript types; avoid `any`. If unavoidable, explain why and constrain its scope.
3. Validate all external/message inputs at module boundaries.
4. Use explicit error types or stable error codes where appropriate.
5. Keep user-facing errors actionable and non-technical.
6. Do not swallow errors or report success before Chrome confirms the relevant operation.
7. Do not introduce unrelated formatting churn or refactor unrelated modules.
8. Do not add a dependency for a small utility that can be implemented safely with platform APIs.
9. Update comments only when they add context not obvious from the code.

### Step 4 — Verify

Run the checks available in the repository, at minimum:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

If scripts differ, use the repository's actual scripts and document the substitution. Do not claim a check passed unless it was actually run and passed.

For browser-facing changes, also verify in Chrome:
- Extension loads without manifest errors.
- Popup opens and renders correctly.
- Capture works on a normal HTTPS page.
- Downloaded PNG opens and has expected viewport dimensions.
- Restricted pages show a clear error.
- Repeated capture does not break the UI or exceed the capture rate limit.
- No unexpected permission prompt appears.

### Step 5 — Review diff

Before committing:

```bash
git diff --check
git diff --stat
git diff
git status --short
```

Review for:
- Accidental secrets, tokens, personal data, or screenshot payloads.
- Debug logs and temporary files.
- Unnecessary permissions or dependencies.
- Missing tests and documentation.
- Accessibility regressions.
- Unintended generated/build artifacts.

### Step 6 — Update docs and version

Update `spec.md`, `design.md`, or this file when the change affects documented behavior, architecture, UX, contribution rules, or release policy.

Follow the semantic versioning and release rules in Section 7. Do not bump the product version for every local commit; use the change classification to decide whether a release version change is warranted.

### Step 7 — Commit

Use the Git rules in Section 8. A code change is not complete until its checks, diff review, and commit message are coherent. If asked not to commit, do not commit; still provide the suggested commit message.

### Step 8 — Report

Summarize:
- What changed and why.
- Files/modules affected.
- Commands/tests actually run and their outcomes.
- Any manual Chrome verification not performed.
- Permission/dependency/version impact.
- Commit hash if committed.
- Remaining risks or follow-up tasks.

Never claim that a build, test, browser check, or commit happened if it did not.

## 6. Code quality standards

- TypeScript strict mode; prefer discriminated unions for messages and states.
- Keep Chrome API calls behind small adapters/services to improve testability.
- Use `unknown` plus validation instead of trusting untyped message data.
- Avoid coupling React components directly to Chrome APIs when a service/hook boundary is practical.
- Keep functions focused and side effects explicit.
- Handle rejected promises and Chrome runtime errors.
- Revoke object URLs only when it is safe to do so; do not revoke before a download consumer has finished reading them.
- Avoid storing screenshot Data URLs in React state longer than needed.
- Avoid logging screenshot content, page text, URLs with sensitive query strings, or user data.
- Keep accessibility in mind: labels, focus states, keyboard navigation, reduced motion, and contrast.
- Use consistent naming: `*.service.ts` for services, `*.test.ts(x)` for tests, and clear domain types.

## 7. Versioning guide — detailed

Use **Semantic Versioning 2.0.0** for the extension's public version:

`MAJOR.MINOR.PATCH`

Examples: `0.1.0`, `0.2.0`, `1.0.0`, `1.0.1`.

The Chrome manifest `version` must contain a Chrome-compatible numeric version (one to four dot-separated integer components, no prerelease suffix). Keep it aligned with the release SemVer core. The package version may use SemVer prerelease identifiers during development; the manifest version must not.

### 7.1 Meaning of each number

- **MAJOR** (`X.0.0`): incompatible change to a released product contract or a substantial breaking behavior change. Before `1.0.0`, breaking changes may be represented by MINOR increments, but document them.
- **MINOR** (`0.X.0`): backward-compatible user-facing feature or meaningful capability addition.
- **PATCH** (`0.0.X`): backward-compatible bug fix, stability improvement, security fix, or small non-feature correction.
- **Pre-release** (`1.2.0-alpha.1`, `1.2.0-beta.1`, `1.2.0-rc.1`): validation builds that are not final releases. Use package metadata/tagging; do not put prerelease strings in `manifest.json`.

### 7.2 Change classification examples

| Change | Version impact |
|---|---|
| Fix incorrect filename generation | PATCH |
| Fix popup layout without behavior change | PATCH |
| Improve error message for unsupported tabs | PATCH |
| Add JPEG export | MINOR |
| Add selected-area capture | MINOR |
| Add full-page capture | MINOR |
| Add optional shortcut customization | MINOR |
| Change default output format from PNG to JPEG | Usually MINOR; document migration/behavior |
| Remove a supported capture mode | MAJOR |
| Change message/API contract used by a separately versioned integration | MAJOR if incompatible |
| Internal refactor with identical behavior | No release bump by itself |
| Documentation-only correction | No release bump by itself |
| CI-only change | No release bump by itself |

For a pre-1.0 product, communicate breaking changes clearly even if represented as a MINOR bump.

### 7.3 Development version policy

- Initial development starts at `0.1.0` unless the repository already has a version.
- Keep `package.json` version and `manifest.json` version synchronized for stable releases.
- Do not increment the manifest version for every commit.
- Use prerelease package versions for test channels if needed, for example `0.3.0-beta.1`; use a numeric manifest version such as `0.3.0` or `0.3.1` for the packaged build and distinguish the channel in release notes/build naming.
- Never reuse a published version. Chrome Web Store uploads require a version higher than the currently published version.
- If a release is rejected and code is changed for resubmission, increment the version before uploading again.

### 7.4 Release decision procedure

For each change set, ask in order:

1. Does it remove or incompatibly alter an existing supported behavior or public contract? If yes, MAJOR (or documented MINOR while pre-1.0).
2. Does it add a user-visible capability while preserving existing behavior? If yes, MINOR.
3. Is it a backward-compatible fix, hardening, or polish? If yes, PATCH.
4. Is it internal-only or documentation-only with no shipped behavior change? No product version bump.

If a release contains several change types, choose the highest impact: MAJOR > MINOR > PATCH.

### 7.5 Version sources and synchronization

At release time, check all version-bearing locations:

- `package.json` → `version`.
- `public/manifest.json` or generated manifest source → `version`.
- Any version constant used by the UI, if one exists.
- `CHANGELOG.md` release heading.
- Git tag.

Avoid maintaining duplicate version constants unless necessary. Prefer deriving UI display from build metadata or a single source of truth where practical.

### 7.6 Changelog policy

Maintain `CHANGELOG.md` using a Keep a Changelog-inspired structure:

```markdown
# Changelog

## [Unreleased]
### Added
### Changed
### Fixed
### Security
### Removed

## [0.1.0] - YYYY-MM-DD
### Added
- Initial visible viewport PNG capture.
```

- Add user-visible changes under `[Unreleased]` as work lands.
- At release, move those entries under the new version and date.
- Write concise, user-focused notes; avoid listing every internal file edit.
- Mention permission changes, data handling changes, and known limitations explicitly.
- Do not fabricate a release date; use the actual release date.

### 7.7 Release checklist

1. Ensure working tree is clean.
2. Confirm all tests, lint, typecheck, and build pass.
3. Complete manual Chrome smoke test.
4. Review permission changes and privacy implications.
5. Update changelog.
6. Update package and manifest versions consistently.
7. Inspect the generated extension package and ensure no secrets/source maps/test files are unintentionally included.
8. Commit the release metadata.
9. Create an annotated Git tag, e.g. `v0.2.0`.
10. Build and archive the release artifact.
11. Upload to Chrome Web Store.
12. Record submission/review status and any follow-up version increments.

Suggested commands:

```bash
git status --short
pnpm typecheck && pnpm lint && pnpm test && pnpm build
git diff --check
git add package.json public/manifest.json CHANGELOG.md
git commit -m "chore(release): prepare v0.2.0"
git tag -a v0.2.0 -m "Release v0.2.0"
```

Adjust manifest path and scripts to the actual repository. Do not run release commands until the release is explicitly approved.

## 8. Git guide — required for every code change

### 8.1 Branch strategy

Use a lightweight trunk-based workflow:

- `main`: always buildable; contains reviewed, stable work.
- `feat/<short-name>`: new capability.
- `fix/<short-name>`: bug fix.
- `refactor/<short-name>`: behavior-preserving internal change.
- `docs/<short-name>`: documentation-only work.
- `chore/<short-name>`: tooling, dependencies, CI, maintenance.
- `release/<version>`: optional release preparation branch.

Examples:
- `feat/visible-capture`
- `fix/download-filename`
- `docs/versioning-guide`

Do not work directly on `main` unless explicitly instructed and the project workflow allows it.

### 8.2 Start-of-task commands

Always inspect state first:

```bash
git status --short --branch
git branch --show-current
git log -5 --oneline
```

If there are uncommitted changes, determine whether they belong to the current task. Never reset, clean, checkout over, or discard user changes without explicit permission.

### 8.3 Commit message convention

Use **Conventional Commits**:

`<type>(<scope>): <imperative summary>`

Allowed types:

- `feat`: user-visible capability.
- `fix`: bug fix.
- `docs`: documentation.
- `style`: formatting only; no behavior change.
- `refactor`: internal restructuring; no behavior change intended.
- `perf`: performance improvement.
- `test`: tests only.
- `build`: build system or packaging.
- `ci`: continuous integration.
- `chore`: maintenance.
- `revert`: revert a previous commit.

Examples:

```text
feat(capture): add visible viewport capture
fix(download): generate safe filenames for long titles
docs(agent): define release and git workflow
refactor(capture): isolate chrome tab adapter
test(image): cover invalid image payloads
chore(deps): update vite toolchain
```

Rules:
- Use present-tense imperative wording (“add”, “fix”, “document”), not “added”.
- Keep the summary concise (ideally <= 72 characters).
- Scope is optional but useful.
- Use a body to explain why, trade-offs, migration, or permission changes.
- Add `BREAKING CHANGE: ...` in the footer when appropriate.
- Never claim tests passed in the commit message unless verified.

### 8.4 Commit frequency and granularity

- Commit after each coherent, independently reviewable unit of work.
- Do not create one giant commit for unrelated UI, architecture, and tooling changes.
- Do not create noisy commits for every tiny keystroke.
- Keep formatting-only changes separate from logic changes when practical.
- Tests should normally be committed with the behavior they validate.
- Documentation describing a feature should be committed with that feature when possible.
- If a change is incomplete or failing, do not present it as a finished feature. Use a clearly marked WIP commit only when the team explicitly wants checkpoint commits.

### 8.5 Stage safely

Prefer explicit paths:

```bash
git add src/services/capture.service.ts src/services/capture.service.test.ts
git diff --cached
git status --short
```

Avoid `git add .` when unrelated or generated files may exist. Never commit:
- `.env` files, credentials, tokens, private keys.
- Captured screenshots or personal page data.
- `node_modules/`, build output, temporary files, editor state.
- Local browser profiles or user-specific test artifacts.

Review `.gitignore` whenever new generated artifacts are introduced.

### 8.6 Before every commit

Run the relevant checks and inspect the staged diff:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
git diff --check
git diff --cached --stat
git diff --cached
```

For docs-only changes, code checks may be unnecessary; run Markdown lint if configured and still inspect the diff.

### 8.7 Pull, merge, and conflict rules

- Fetch and inspect upstream before integrating shared work.
- Prefer small, focused branches and pull requests.
- Do not force-push shared branches.
- Do not rewrite published history.
- Resolve conflicts by understanding both sides; never blindly choose “ours” or “theirs”.
- Re-run relevant tests after conflict resolution.
- Use `git revert` for undoing changes already shared or released.
- Use `git reset` only for local, unpublished work and only when safe/authorized.

### 8.8 End-of-task Git report

Report:
- Branch name.
- Commit hash and subject, if committed.
- Whether the working tree is clean.
- Files changed.
- Checks run.
- Any uncommitted changes intentionally left behind.

## 9. Security and privacy requirements

- No network transmission of screenshots, page DOM, or page text.
- No analytics or telemetry in MVP.
- No credentials or user data in logs.
- Avoid broad host permissions.
- Validate messages received from popup/content scripts.
- Treat tab URLs and page titles as potentially sensitive; use only as needed for filenames and sanitize them.
- Sanitize filename characters and enforce a reasonable maximum length.
- Never include full URL query strings or fragments in filenames.
- Keep dependencies updated and review dependency additions for maintenance and supply-chain risk.

## 10. Definition of done

A task is done only when all applicable items are true:

- [ ] Requirement and acceptance criteria are understood.
- [ ] Implementation is scoped and modular.
- [ ] Tests added/updated and passing.
- [ ] Typecheck, lint, and build pass (or deviations are reported).
- [ ] Browser smoke test completed for UI/API changes, or explicitly marked not run.
- [ ] Permissions and privacy impact reviewed.
- [ ] Documentation updated where needed.
- [ ] Diff reviewed; no unrelated files or sensitive data.
- [ ] Version/changelog impact assessed.
- [ ] Commit follows Conventional Commits, unless committing was not requested.
- [ ] Final report accurately states what was and was not verified.
