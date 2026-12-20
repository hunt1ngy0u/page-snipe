import { createScreenshotFilename } from '../services/filename.service';
import { downloadScreenshot } from './download';
import type { CaptureFailure, CaptureRequest, CaptureResponse, CaptureSuccess } from '../shared/messages';

let lastCaptureStartedAt = 0;
const CAPTURE_INTERVAL_MS = 500;

function failure(requestId: string, code: CaptureFailure['error']['code'], message: string): CaptureFailure {
  return { type: 'CAPTURE_FAILURE', requestId, error: { code, message } };
}

function getHostname(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    return parsed.hostname;
  } catch {
    return undefined;
  }
}

export async function captureVisible(request: CaptureRequest): Promise<CaptureResponse> {
  const now = Date.now();
  if (now - lastCaptureStartedAt < CAPTURE_INTERVAL_MS) {
    return failure(request.requestId, 'CAPTURE_FAILED', 'Please wait a moment before taking another screenshot.');
  }
  lastCaptureStartedAt = now;

  let activeTab: chrome.tabs.Tab | undefined;
  try {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    activeTab = tabs[0];
  } catch {
    return failure(request.requestId, 'NO_ACTIVE_TAB', 'No active tab is available.');
  }

  if (!activeTab?.id || !activeTab.windowId) {
    return failure(request.requestId, 'NO_ACTIVE_TAB', 'No active tab is available.');
  }

  const hostname = getHostname(activeTab.url);
  if (!hostname) {
    return failure(request.requestId, 'UNSUPPORTED_PAGE', "This page can't be captured. Try a regular website tab.");
  }

  let imageDataUrl: string;
  try {
    imageDataUrl = await chrome.tabs.captureVisibleTab(activeTab.windowId, { format: 'png' });
  } catch {
    return failure(request.requestId, 'CAPTURE_FAILED', 'Screenshot failed. Please try again.');
  }

  const filename = createScreenshotFilename(hostname);
  try {
    const downloadId = await downloadScreenshot(imageDataUrl, filename, request.requestId);
    const response: CaptureSuccess = {
      type: 'CAPTURE_SUCCESS',
      requestId: request.requestId,
      downloadId,
      filename,
    };
    return response;
  } catch {
    return failure(request.requestId, 'DOWNLOAD_FAILED', "The screenshot was captured, but couldn't be downloaded.");
  }
}
