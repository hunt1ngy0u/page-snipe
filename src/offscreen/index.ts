import { calculateCropBounds } from '../services/crop.service';
import { isSelectionRect, type SelectionRect } from '../shared/messages';

type CreateObjectUrlMessage = {
  target: 'offscreen';
  type: 'CREATE_OBJECT_URL';
  requestId: string;
  dataUrl: string;
};

type CropImageMessage = {
  target: 'offscreen';
  type: 'CROP_IMAGE';
  requestId: string;
  dataUrl: string;
  selection: SelectionRect;
};

type RevokeObjectUrlMessage = {
  target: 'offscreen';
  type: 'REVOKE_OBJECT_URL';
  requestId: string;
};

const objectUrls = new Map<string, string>();
const cleanupTimers = new Map<string, number>();

function isCreateMessage(value: unknown): value is CreateObjectUrlMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.target === 'offscreen'
    && candidate.type === 'CREATE_OBJECT_URL'
    && typeof candidate.requestId === 'string'
    && typeof candidate.dataUrl === 'string'
    && candidate.dataUrl.startsWith('data:image/png;base64,');
}

function isCropMessage(value: unknown): value is CropImageMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.target === 'offscreen'
    && candidate.type === 'CROP_IMAGE'
    && typeof candidate.requestId === 'string'
    && typeof candidate.dataUrl === 'string'
    && candidate.dataUrl.startsWith('data:image/png;base64,')
    && isSelectionRect(candidate.selection);
}

function isRevokeMessage(value: unknown): value is RevokeObjectUrlMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.target === 'offscreen'
    && candidate.type === 'REVOKE_OBJECT_URL'
    && typeof candidate.requestId === 'string';
}

function revoke(requestId: string): void {
  const objectUrl = objectUrls.get(requestId);
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrls.delete(requestId);
  const timer = cleanupTimers.get(requestId);
  if (timer !== undefined) window.clearTimeout(timer);
  cleanupTimers.delete(requestId);
}

function registerObjectUrl(requestId: string, blob: Blob): string {
  revoke(requestId);
  const objectUrl = URL.createObjectURL(blob);
  objectUrls.set(requestId, objectUrl);
  const timer = window.setTimeout(() => revoke(requestId), 120_000);
  cleanupTimers.set(requestId, timer);
  return objectUrl;
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode screenshot image.'));
    img.src = dataUrl;
  });
}

async function cropImageToBlob(dataUrl: string, selection: SelectionRect): Promise<Blob> {
  const img = await loadImage(dataUrl);
  const bounds = calculateCropBounds(selection, img.naturalWidth, img.naturalHeight);
  if (!bounds) {
    throw new Error('Selection area is outside the captured viewport.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = bounds.sw;
  canvas.height = bounds.sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, 0, 0, bounds.sw, bounds.sh);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode cropped PNG.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (isRevokeMessage(message)) {
    revoke(message.requestId);
    sendResponse({ type: 'OBJECT_URL_REVOKED', requestId: message.requestId });
    return false;
  }

  if (isCropMessage(message)) {
    void cropImageToBlob(message.dataUrl, message.selection)
      .then((blob) => {
        const objectUrl = registerObjectUrl(message.requestId, blob);
        sendResponse({ type: 'OBJECT_URL_CREATED', requestId: message.requestId, objectUrl });
      })
      .catch(() => sendResponse({ type: 'OBJECT_URL_FAILED', requestId: message.requestId }));
    return true;
  }

  if (!isCreateMessage(message)) return false;

  void fetch(message.dataUrl)
    .then((response) => {
      if (!response.ok) throw new Error('Invalid screenshot data.');
      return response.blob();
    })
    .then((blob) => {
      if (blob.type !== 'image/png') throw new Error('Screenshot is not a PNG.');
      const objectUrl = registerObjectUrl(message.requestId, blob);
      sendResponse({ type: 'OBJECT_URL_CREATED', requestId: message.requestId, objectUrl });
    })
    .catch(() => sendResponse({ type: 'OBJECT_URL_FAILED', requestId: message.requestId }));

  return true;
});
