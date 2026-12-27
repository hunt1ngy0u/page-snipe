import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  CircleAlert,
  Crop,
  LoaderCircle,
  LockKeyhole,
} from 'lucide-react';
import {
  DEFAULT_CAPTURE_SETTINGS,
  loadCaptureSettings,
  MAX_JPEG_QUALITY,
  MIN_JPEG_QUALITY,
  saveCaptureSettings,
  type CaptureSettings,
} from '../services/settings.service';
import type { CaptureFormat, CaptureRequest, CaptureResponse } from '../shared/messages';

type UiState =
  | { status: 'idle' }
  | { status: 'capturing'; mode: 'visible' | 'selected' }
  | { status: 'success'; filename: string }
  | { status: 'error'; message: string };

const isMac = typeof navigator !== 'undefined'
  && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

const VISIBLE_SHORTCUT = isMac ? '⌘⇧S' : 'Ctrl+Shift+S';
const AREA_SHORTCUT = isMac ? '⌘⇧X' : 'Ctrl+Shift+X';

export default function App() {
  const [state, setState] = useState<UiState>({ status: 'idle' });
  const [settings, setSettings] = useState<CaptureSettings>(DEFAULT_CAPTURE_SETTINGS);
  const isBusy = state.status === 'capturing';
  const isCapturingVisible = state.status === 'capturing' && state.mode === 'visible';
  const isStartingSelection = state.status === 'capturing' && state.mode === 'selected';

  useEffect(() => {
    let active = true;
    void loadCaptureSettings().then((loaded) => {
      if (active) setSettings(loaded);
    });
    return () => { active = false; };
  }, []);

  function updateFormat(format: CaptureFormat) {
    const next = { ...settings, format };
    setSettings(next);
    void saveCaptureSettings(next);
  }

  function updateQuality(jpegQuality: number) {
    const next = { ...settings, jpegQuality };
    setSettings(next);
    void saveCaptureSettings(next);
  }

  async function handleCaptureVisible() {
    if (isBusy) return;
    setState({ status: 'capturing', mode: 'visible' });

    const request: CaptureRequest = {
      type: 'CAPTURE_VISIBLE',
      requestId: crypto.randomUUID(),
      format: settings.format,
      ...(settings.format === 'jpeg' ? { quality: settings.jpegQuality } : {}),
    };

    try {
      const response = await chrome.runtime.sendMessage(request) as CaptureResponse | undefined;
      if (response?.type === 'CAPTURE_SUCCESS') {
        setState({ status: 'success', filename: response.filename });
      } else if (response?.type === 'CAPTURE_FAILURE') {
        setState({ status: 'error', message: response.error.message });
      } else {
        setState({ status: 'error', message: 'Something went wrong. Please try again.' });
      }
    } catch {
      setState({ status: 'error', message: 'Something went wrong. Please try again.' });
    }
  }

  async function handleCaptureSelected() {
    if (isBusy) return;
    setState({ status: 'capturing', mode: 'selected' });

    const request: CaptureRequest = {
      type: 'START_AREA_SELECTION',
      requestId: crypto.randomUUID(),
      format: settings.format,
      ...(settings.format === 'jpeg' ? { quality: settings.jpegQuality } : {}),
    };

    try {
      const response = await chrome.runtime.sendMessage(request) as CaptureResponse | undefined;
      if (response?.type === 'SELECTION_STARTED') {
        window.close();
        setState({ status: 'idle' });
      } else if (response?.type === 'CAPTURE_FAILURE') {
        setState({ status: 'error', message: response.error.message });
      } else {
        setState({ status: 'error', message: 'Something went wrong. Please try again.' });
      }
    } catch {
      setState({ status: 'error', message: 'Something went wrong. Please try again.' });
    }
  }

  const visibleLabel = isCapturingVisible ? 'Capturing…' : 'Capture visible area';
  const areaLabel = isStartingSelection ? 'Starting selection…' : 'Capture selected area';
  const formatBadge = settings.format === 'jpeg' ? `JPEG · ${settings.jpegQuality}%` : 'PNG';

  return (
    <main className="popup-shell">
      <header className="app-header">
        <div className="brand-group">
          <img className="app-mark" src="icons/icon48.png" alt="" />
          <span className="app-name">Page Snipe</span>
        </div>
        <div className="header-meta" aria-label="Extension metadata">
          <span className="format-pill">{formatBadge}</span>
          <span className="version-label">0.3.0</span>
        </div>
      </header>

      <section className="intro" aria-labelledby="intro-title">
        <h1 id="intro-title">Capture what you see.</h1>
        <p>Save the visible tab or drag to capture a specific area.</p>
      </section>

      <div className="action-menu" role="group" aria-label="Capture actions">
        <button
          id="capture-visible-btn"
          className="action-row action-row-primary"
          type="button"
          onClick={handleCaptureVisible}
          disabled={isBusy}
          aria-label={visibleLabel}
          aria-describedby="visible-desc"
        >
          <span className="action-icon-wrap action-icon-primary" aria-hidden="true">
            {isCapturingVisible ? (
              <LoaderCircle className="action-icon spinner" />
            ) : (
              <Camera className="action-icon" />
            )}
          </span>
          <span className="action-copy">
            <span className="action-title">{visibleLabel}</span>
            <span id="visible-desc" className="action-desc">
              Save current viewport
            </span>
          </span>
          <kbd className="shortcut-chip" aria-hidden="true">
            {VISIBLE_SHORTCUT}
          </kbd>
        </button>

        <div className="menu-divider" aria-hidden="true" />

        <button
          id="capture-area-btn"
          className="action-row"
          type="button"
          onClick={handleCaptureSelected}
          disabled={isBusy}
          aria-label={areaLabel}
          aria-describedby="area-desc"
        >
          <span className="action-icon-wrap action-icon-secondary" aria-hidden="true">
            {isStartingSelection ? (
              <LoaderCircle className="action-icon spinner" />
            ) : (
              <Crop className="action-icon" />
            )}
          </span>
          <span className="action-copy">
            <span className="action-title">{areaLabel}</span>
            <span id="area-desc" className="action-desc">
              Drag to select a region
            </span>
          </span>
          <kbd className="shortcut-chip" aria-hidden="true">
            {AREA_SHORTCUT}
          </kbd>
        </button>
      </div>

      <section className="settings-card" aria-label="Export settings">
        <div className="setting-row">
          <span className="setting-label" id="format-label">Format</span>
          <div className="segmented-control" role="radiogroup" aria-labelledby="format-label">
            <button
              type="button"
              role="radio"
              aria-checked={settings.format === 'png'}
              className={`segment-btn${settings.format === 'png' ? ' is-active' : ''}`}
              onClick={() => updateFormat('png')}
              disabled={isBusy}
            >
              PNG
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={settings.format === 'jpeg'}
              className={`segment-btn${settings.format === 'jpeg' ? ' is-active' : ''}`}
              onClick={() => updateFormat('jpeg')}
              disabled={isBusy}
            >
              JPEG
            </button>
          </div>
        </div>

        {settings.format === 'jpeg' && (
          <>
            <div className="menu-divider" aria-hidden="true" />
            <div className="setting-row quality-row">
              <label className="setting-label" htmlFor="jpeg-quality-slider">
                Quality
              </label>
              <div className="quality-control">
                <input
                  id="jpeg-quality-slider"
                  className="quality-slider"
                  type="range"
                  min={MIN_JPEG_QUALITY}
                  max={MAX_JPEG_QUALITY}
                  step={5}
                  value={settings.jpegQuality}
                  onChange={(event) => updateQuality(Number(event.target.value))}
                  disabled={isBusy}
                  aria-label="JPEG quality"
                />
                <span className="quality-value">{settings.jpegQuality}%</span>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="status-region" aria-live="polite" aria-atomic="true">
        {state.status === 'success' && (
          <div className="status-toast success-toast" role="status">
            <CheckCircle2 className="status-icon" size={16} aria-hidden="true" />
            <div className="status-copy">
              <strong>Screenshot saved</strong>
              <span title={state.filename}>{state.filename}</span>
            </div>
          </div>
        )}
        {state.status === 'error' && (
          <div className="status-toast error-toast" role="alert">
            <CircleAlert className="status-icon" size={16} aria-hidden="true" />
            <div className="status-copy">
              <strong>Couldn&apos;t capture this page</strong>
              <span>{state.message}</span>
            </div>
          </div>
        )}
      </div>

      <footer className="popup-footer">
        <span className="privacy-note">
          <LockKeyhole size={12} aria-hidden="true" />
          <span>Captured locally. Nothing is uploaded.</span>
        </span>
      </footer>
    </main>
  );
}
