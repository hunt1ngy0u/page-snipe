import { useState } from 'react';
import { Camera, CheckCircle2, CircleAlert, Crop, LoaderCircle, LockKeyhole } from 'lucide-react';
import type { CaptureRequest, CaptureResponse } from '../shared/messages';

type UiState =
  | { status: 'idle' }
  | { status: 'capturing'; mode: 'visible' | 'selected' }
  | { status: 'success'; filename: string }
  | { status: 'error'; message: string };

export default function App() {
  const [state, setState] = useState<UiState>({ status: 'idle' });
  const isBusy = state.status === 'capturing';
  const isCapturingVisible = state.status === 'capturing' && state.mode === 'visible';
  const isStartingSelection = state.status === 'capturing' && state.mode === 'selected';

  async function handleCaptureVisible() {
    if (isBusy) return;
    setState({ status: 'capturing', mode: 'visible' });

    const request: CaptureRequest = {
      type: 'CAPTURE_VISIBLE',
      requestId: crypto.randomUUID(),
      format: 'png',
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
      format: 'png',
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

  return (
    <main className="popup-shell">
      <header className="app-header">
        <img className="app-mark" src="icons/icon48.png" alt="" />
        <span className="app-name">Page Snipe</span>
        <span className="version-label">0.2.0</span>
      </header>

      <section className="intro" aria-labelledby="intro-title">
        <h1 id="intro-title">Capture what you see.</h1>
        <p>Save the visible tab or select a specific area as a PNG.</p>
      </section>

      <div className="actions-stack">
        <button className="capture-button" type="button" onClick={handleCaptureVisible} disabled={isBusy}>
          {isCapturingVisible ? <LoaderCircle className="button-icon spinner" aria-hidden="true" /> : <Camera className="button-icon" aria-hidden="true" />}
          <span>{isCapturingVisible ? 'Capturing…' : 'Capture visible area'}</span>
        </button>

        <button className="capture-button secondary-button" type="button" onClick={handleCaptureSelected} disabled={isBusy}>
          {isStartingSelection ? <LoaderCircle className="button-icon spinner" aria-hidden="true" /> : <Crop className="button-icon" aria-hidden="true" />}
          <span>{isStartingSelection ? 'Starting selection…' : 'Capture selected area'}</span>
        </button>
      </div>

      <div className="details-row" aria-label="Capture details">
        <span className="format-pill">PNG</span>
        <span className="privacy-note"><LockKeyhole size={13} aria-hidden="true" /> Captured locally. Nothing is uploaded.</span>
      </div>

      <div className="status-region" aria-live="polite" aria-atomic="true">
        {state.status === 'success' && (
          <div className="status-panel success-panel">
            <CheckCircle2 className="status-icon" size={17} aria-hidden="true" />
            <div className="status-copy">
              <strong>Screenshot saved</strong>
              <span title={state.filename}>{state.filename}</span>
            </div>
          </div>
        )}
        {state.status === 'error' && (
          <div className="status-panel error-panel">
            <CircleAlert className="status-icon" size={17} aria-hidden="true" />
            <div className="status-copy"><strong>Couldn't capture this page</strong><span>{state.message}</span></div>
          </div>
        )}
      </div>

      <footer className="popup-footer">
        <span>Made for the moments worth keeping.</span>
        <span className="footer-dot" aria-hidden="true">·</span>
        <span>Private by design</span>
      </footer>
    </main>
  );
}
