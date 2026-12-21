export type CaptureFormat = 'png' | 'jpeg';

export type SelectionRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
};

export type CaptureVisibleRequest = {
  type: 'CAPTURE_VISIBLE';
  requestId: string;
  format: CaptureFormat;
  quality?: number;
};

export type StartAreaSelectionRequest = {
  type: 'START_AREA_SELECTION';
  requestId: string;
  format: CaptureFormat;
  quality?: number;
};

export type CaptureRequest = CaptureVisibleRequest | StartAreaSelectionRequest;

export type AreaSelectedMessage = {
  type: 'AREA_SELECTED';
  requestId: string;
  format: CaptureFormat;
  quality?: number;
  selection: SelectionRect;
};

export type AreaSelectionCancelledMessage = {
  type: 'AREA_SELECTION_CANCELLED';
  requestId: string;
};

export type AreaSelectionMessage = AreaSelectedMessage | AreaSelectionCancelledMessage;

export type CaptureSuccess = {
  type: 'CAPTURE_SUCCESS';
  requestId: string;
  downloadId: number;
  filename: string;
};

export type SelectionStarted = {
  type: 'SELECTION_STARTED';
  requestId: string;
};

export type CaptureFailure = {
  type: 'CAPTURE_FAILURE';
  requestId: string;
  error: {
    code: 'NO_ACTIVE_TAB' | 'UNSUPPORTED_PAGE' | 'CAPTURE_FAILED' | 'DOWNLOAD_FAILED' | 'UNKNOWN';
    message: string;
  };
};

export type CaptureResponse = CaptureSuccess | SelectionStarted | CaptureFailure;

function isValidRequestId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 128;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function isCaptureFormat(value: unknown): value is CaptureFormat {
  return value === 'png' || value === 'jpeg';
}

export function isValidJpegQuality(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100;
}

function isValidOptionalQuality(format: CaptureFormat, quality: unknown): boolean {
  if (quality === undefined) return true;
  if (format === 'png') return false;
  return isValidJpegQuality(quality);
}

export function isSelectionRect(value: unknown): value is SelectionRect {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return isFiniteNonNegative(candidate.x)
    && isFiniteNonNegative(candidate.y)
    && isFinitePositive(candidate.width)
    && isFinitePositive(candidate.height)
    && isFinitePositive(candidate.viewportWidth)
    && isFinitePositive(candidate.viewportHeight)
    && isFinitePositive(candidate.devicePixelRatio)
    && candidate.x < candidate.viewportWidth
    && candidate.y < candidate.viewportHeight;
}

export function isCaptureRequest(value: unknown): value is CaptureRequest {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (candidate.type !== 'CAPTURE_VISIBLE' && candidate.type !== 'START_AREA_SELECTION') {
    return false;
  }
  if (!isValidRequestId(candidate.requestId) || !isCaptureFormat(candidate.format)) {
    return false;
  }
  return isValidOptionalQuality(candidate.format, candidate.quality);
}

export function isAreaSelectionMessage(value: unknown): value is AreaSelectionMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (!isValidRequestId(candidate.requestId)) return false;

  if (candidate.type === 'AREA_SELECTION_CANCELLED') {
    return true;
  }

  return candidate.type === 'AREA_SELECTED'
    && isCaptureFormat(candidate.format)
    && isValidOptionalQuality(candidate.format, candidate.quality)
    && isSelectionRect(candidate.selection);
}
