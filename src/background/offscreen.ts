import type { CaptureFormat, SelectionRect } from '../shared/messages';

type CreateObjectUrlResponse = { type: 'OBJECT_URL_CREATED'; requestId: string; objectUrl: string };

let offscreenCreation: Promise<void> | undefined;

async function ensureOffscreenDocument(): Promise<void> {
  const offscreenUrl = chrome.runtime.getURL('offscreen.html');
  // @types/chrome versions in the 0.0.320 range omit OFFSCREEN_DOCUMENT
  // from ContextType and expose getContexts with callback-era overloads.
  // Keep the runtime API shape explicit and isolate that typing mismatch here.
  const getContexts = chrome.runtime.getContexts as unknown as (filter: {
    contextTypes: string[];
    documentUrls: string[];
  }) => Promise<unknown[]>;
  const contexts = await getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [offscreenUrl],
  });

  if (contexts.length > 0) return;

  if (!offscreenCreation) {
    offscreenCreation = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['BLOBS'],
      justification: 'Crop selected-area screenshots and create local object URLs for Chrome downloads.',
    }).finally(() => { offscreenCreation = undefined; });
  }
  await offscreenCreation;
}

export async function createScreenshotObjectUrl(
  dataUrl: string,
  requestId: string,
  format: CaptureFormat,
): Promise<string> {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({
    target: 'offscreen',
    type: 'CREATE_OBJECT_URL',
    requestId,
    dataUrl,
    format,
  }) as CreateObjectUrlResponse | { type: 'OBJECT_URL_FAILED'; requestId: string } | undefined;

  if (response?.type !== 'OBJECT_URL_CREATED' || response.requestId !== requestId) {
    throw new Error('Could not prepare screenshot download.');
  }
  return response.objectUrl;
}

export async function createCroppedScreenshotObjectUrl(
  dataUrl: string,
  requestId: string,
  selection: SelectionRect,
  format: CaptureFormat,
  quality?: number,
): Promise<string> {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({
    target: 'offscreen',
    type: 'CROP_IMAGE',
    requestId,
    dataUrl,
    selection,
    format,
    quality,
  }) as CreateObjectUrlResponse | { type: 'OBJECT_URL_FAILED'; requestId: string } | undefined;

  if (response?.type !== 'OBJECT_URL_CREATED' || response.requestId !== requestId) {
    throw new Error('Could not crop selected area.');
  }
  return response.objectUrl;
}

export function revokeScreenshotObjectUrl(requestId: string): void {
  void chrome.runtime.sendMessage({ target: 'offscreen', type: 'REVOKE_OBJECT_URL', requestId }).catch(() => undefined);
}
