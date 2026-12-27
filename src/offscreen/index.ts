import { calculateCropBounds } from '../services/crop.service';
import {
  isCaptureFormat,
  isSelectionRect,
  isValidJpegQuality,
  type CaptureFormat,
  type SelectionRect,
} from '../shared/messages';

type CreateObjectUrlMessage = {
  target: 'offscreen';
  type: 'CREATE_OBJECT_URL';
  requestId: string;
  dataUrl: string;
  format: CaptureFormat;
};

type CropImageMessage = {
  target: 'offscreen';
  type: 'CROP_IMAGE';
  requestId: string;
  dataUrl: string;
  selection: SelectionRect;
  format: CaptureFormat;
  quality?: number;
};

type RevokeObjectUrlMessage = {
  target: 'offscreen';
  type: 'REVOKE_OBJECT_URL';
  requestId: string;
};

const objectUrls = new Map<string, string>();
const cleanupTimers = new Map<string, number>();

function isSupportedDataUrl(dataUrl: unknown, format: CaptureFormat): dataUrl is string {
  if (typeof dataUrl !== 'string') return false;
  return format === 'jpeg'
    ? dataUrl.startsWith('data:image/jpeg;base64,')
    : dataUrl.startsWith('data:image/png;base64,');
}

function isCreateMessage(value: unknown): value is CreateObjectUrlMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.target === 'offscreen'
    && candidate.type === 'CREATE_OBJECT_URL'
    && typeof candidate.requestId === 'string'
    && isCaptureFormat(candidate.format)
    && isSupportedDataUrl(candidate.dataUrl, candidate.format);
}

function isCropMessage(value: unknown): value is CropImageMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const validQuality = candidate.quality === undefined
    || (candidate.format === 'jpeg' && isValidJpegQuality(candidate.quality));

  return candidate.target === 'offscreen'
    && candidate.type === 'CROP_IMAGE'
    && typeof candidate.requestId === 'string'
    && isCaptureFormat(candidate.format)
    && validQuality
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

async function cropImageToBlob(
  dataUrl: string,
  selection: SelectionRect,
  format: CaptureFormat,
  quality?: number,
): Promise<Blob> {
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

  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, bounds.sw, bounds.sh);
  }
  ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, 0, 0, bounds.sw, bounds.sh);

  const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const normalizedQuality = format === 'jpeg' && quality !== undefined ? quality / 100 : undefined;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode cropped screenshot.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      normalizedQuality,
    );
  });
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (isRevokeMessage(message)) {
    revoke(message.requestId);
    sendResponse({ type: 'OBJECT_URL_REVOKED', requestId: message.requestId });
    return false;
  }

  if (isCropMessage(message)) {
    void cropImageToBlob(message.dataUrl, message.selection, message.format, message.quality)
      .then((blob) => {
        const objectUrl = registerObjectUrl(message.requestId, blob);
        sendResponse({ type: 'OBJECT_URL_CREATED', requestId: message.requestId, objectUrl });
      })
      .catch(() => sendResponse({ type: 'OBJECT_URL_FAILED', requestId: message.requestId }));
    return true;
  }

  if (!isCreateMessage(message)) return false;

  const expectedMime = message.format === 'jpeg' ? 'image/jpeg' : 'image/png';

  void fetch(message.dataUrl)
    .then((response) => {
      if (!response.ok) throw new Error('Invalid screenshot data.');
      return response.blob();
    })
    .then((blob) => {
      if (blob.type !== expectedMime) throw new Error('Unexpected screenshot MIME type.');
      const objectUrl = registerObjectUrl(message.requestId, blob);
      sendResponse({ type: 'OBJECT_URL_CREATED', requestId: message.requestId, objectUrl });
    })
    .catch(() => sendResponse({ type: 'OBJECT_URL_FAILED', requestId: message.requestId }));

  return true;
});
