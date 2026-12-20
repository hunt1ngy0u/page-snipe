type CreateObjectUrlMessage = {
  target: 'offscreen';
  type: 'CREATE_OBJECT_URL';
  requestId: string;
  dataUrl: string;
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

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (isRevokeMessage(message)) {
    revoke(message.requestId);
    sendResponse({ type: 'OBJECT_URL_REVOKED', requestId: message.requestId });
    return false;
  }

  if (!isCreateMessage(message)) return false;

  void fetch(message.dataUrl)
    .then((response) => {
      if (!response.ok) throw new Error('Invalid screenshot data.');
      return response.blob();
    })
    .then((blob) => {
      if (blob.type !== 'image/png') throw new Error('Screenshot is not a PNG.');
      revoke(message.requestId);
      const objectUrl = URL.createObjectURL(blob);
      objectUrls.set(message.requestId, objectUrl);
      const timer = window.setTimeout(() => revoke(message.requestId), 120_000);
      cleanupTimers.set(message.requestId, timer);
      sendResponse({ type: 'OBJECT_URL_CREATED', requestId: message.requestId, objectUrl });
    })
    .catch(() => sendResponse({ type: 'OBJECT_URL_FAILED', requestId: message.requestId }));

  return true;
});
