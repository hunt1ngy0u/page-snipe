import { createScreenshotFilename } from '../services/filename.service';
import { DEFAULT_JPEG_QUALITY } from '../services/settings.service';
import { downloadScreenshot } from './download';
import type {
  AreaSelectedMessage,
  CaptureFailure,
  CaptureFormat,
  CaptureRequest,
  CaptureResponse,
  CaptureSuccess,
  SelectionStarted,
} from '../shared/messages';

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

async function resolveActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tabs[0];
}

export async function captureVisible(request: CaptureRequest): Promise<CaptureResponse> {
  const now = Date.now();
  if (now - lastCaptureStartedAt < CAPTURE_INTERVAL_MS) {
    return failure(request.requestId, 'CAPTURE_FAILED', 'Please wait a moment before taking another screenshot.');
  }
  lastCaptureStartedAt = now;

  let activeTab: chrome.tabs.Tab | undefined;
  try {
    activeTab = await resolveActiveTab();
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

  const effectiveQuality = request.format === 'jpeg'
    ? (request.quality ?? DEFAULT_JPEG_QUALITY)
    : undefined;

  let imageDataUrl: string;
  try {
    imageDataUrl = await chrome.tabs.captureVisibleTab(
      activeTab.windowId,
      request.format === 'jpeg'
        ? { format: 'jpeg', quality: effectiveQuality }
        : { format: 'png' },
    );
  } catch {
    return failure(request.requestId, 'CAPTURE_FAILED', 'Screenshot failed. Please try again.');
  }

  const filename = createScreenshotFilename(hostname, new Date(), undefined, request.format);
  try {
    const downloadId = await downloadScreenshot(
      imageDataUrl,
      filename,
      request.requestId,
      request.format,
    );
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

export async function startAreaSelection(
  requestId: string,
  format: CaptureFormat = 'png',
  quality?: number,
): Promise<CaptureResponse> {
  let activeTab: chrome.tabs.Tab | undefined;
  try {
    activeTab = await resolveActiveTab();
  } catch {
    return failure(requestId, 'NO_ACTIVE_TAB', 'No active tab is available.');
  }

  if (!activeTab?.id || !activeTab.windowId) {
    return failure(requestId, 'NO_ACTIVE_TAB', 'No active tab is available.');
  }

  const hostname = getHostname(activeTab.url);
  if (!hostname) {
    return failure(requestId, 'UNSUPPORTED_PAGE', "This page can't be captured. Try a regular website tab.");
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: activeTab.id },
      files: ['content.js'],
    });
    await chrome.tabs.sendMessage(activeTab.id, {
      target: 'content',
      type: 'BEGIN_SELECTION',
      requestId,
      format,
      quality: format === 'jpeg' ? (quality ?? DEFAULT_JPEG_QUALITY) : undefined,
    });
    const started: SelectionStarted = { type: 'SELECTION_STARTED', requestId };
    return started;
  } catch {
    return failure(requestId, 'UNSUPPORTED_PAGE', "This page can't be captured. Try a regular website tab.");
  }
}

export async function captureSelectedArea(
  message: AreaSelectedMessage,
  senderTab?: chrome.tabs.Tab,
): Promise<CaptureResponse> {
  const now = Date.now();
  if (now - lastCaptureStartedAt < CAPTURE_INTERVAL_MS) {
    return failure(message.requestId, 'CAPTURE_FAILED', 'Please wait a moment before taking another screenshot.');
  }
  lastCaptureStartedAt = now;

  let targetTab = senderTab;
  if (!targetTab?.id || !targetTab.windowId) {
    try {
      targetTab = await resolveActiveTab();
    } catch {
      return failure(message.requestId, 'NO_ACTIVE_TAB', 'No active tab is available.');
    }
  }

  if (!targetTab?.id || !targetTab.windowId) {
    return failure(message.requestId, 'NO_ACTIVE_TAB', 'No active tab is available.');
  }

  const hostname = getHostname(targetTab.url);
  if (!hostname) {
    return failure(message.requestId, 'UNSUPPORTED_PAGE', "This page can't be captured. Try a regular website tab.");
  }

  let imageDataUrl: string;
  try {
    // Capture lossless PNG before cropping so JPEG areas are encoded only once.
    imageDataUrl = await chrome.tabs.captureVisibleTab(targetTab.windowId, { format: 'png' });
  } catch {
    return failure(message.requestId, 'CAPTURE_FAILED', 'Screenshot failed. Please try again.');
  }

  const effectiveQuality = message.format === 'jpeg'
    ? (message.quality ?? DEFAULT_JPEG_QUALITY)
    : undefined;
  const filename = createScreenshotFilename(hostname, new Date(), 'area', message.format);
  try {
    const downloadId = await downloadScreenshot(
      imageDataUrl,
      filename,
      message.requestId,
      message.format,
      message.selection,
      effectiveQuality,
    );
    const response: CaptureSuccess = {
      type: 'CAPTURE_SUCCESS',
      requestId: message.requestId,
      downloadId,
      filename,
    };
    return response;
  } catch {
    return failure(message.requestId, 'DOWNLOAD_FAILED', "The screenshot was captured, but couldn't be downloaded.");
  }
}
