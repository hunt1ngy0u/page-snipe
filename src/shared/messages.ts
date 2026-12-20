export type CaptureRequest = {
  type: 'CAPTURE_VISIBLE';
  requestId: string;
  format: 'png';
};

export type CaptureSuccess = {
  type: 'CAPTURE_SUCCESS';
  requestId: string;
  downloadId: number;
  filename: string;
};

export type CaptureFailure = {
  type: 'CAPTURE_FAILURE';
  requestId: string;
  error: {
    code: 'NO_ACTIVE_TAB' | 'UNSUPPORTED_PAGE' | 'CAPTURE_FAILED' | 'DOWNLOAD_FAILED' | 'UNKNOWN';
    message: string;
  };
};

export type CaptureResponse = CaptureSuccess | CaptureFailure;

export function isCaptureRequest(value: unknown): value is CaptureRequest {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.type === 'CAPTURE_VISIBLE'
    && typeof candidate.requestId === 'string'
    && candidate.requestId.length > 0
    && candidate.requestId.length <= 128
    && candidate.format === 'png';
}
