import { useState } from 'react';
import { Camera, CheckCircle2, CircleAlert, LoaderCircle, LockKeyhole } from 'lucide-react';
import type { CaptureRequest, CaptureResponse } from '../shared/messages';

type UiState =
  | { status: 'idle' }
  | { status: 'capturing' }
  | { status: 'success'; filename: string }
  | { status: 'error'; message: string };

export default function App() {
  const [state, setState] = useState<UiState>({ status: 'idle' });
  const isBusy = state.status === 'capturing';

  async function handleCapture() {
    if (isBusy) return;
    setState({ status: 'capturing' });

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

  return (
    <main className="popup-shell">
      <header className="app-header">
        <img className="app-mark" src="icons/icon48.png" alt="" />
        <span className="app-name">Page Snipe</span>
        <span className="version-label">0.1.0</span>
      </header>

      <section className="intro" aria-labelledby="intro-title">
        <h1 id="intro-title">Capture what you see.</h1>
        <p>Save the visible part of this tab as an image.</p>
      </section>

      <button className="capture-button" type="button" onClick={handleCapture} disabled={isBusy}>
        {isBusy ? <LoaderCircle className="button-icon spinner" aria-hidden="true" /> : <Camera className="button-icon" aria-hidden="true" />}
        <span>{isBusy ? 'Capturing…' : 'Capture visible area'}</span>
      </button>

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
