import { describe, expect, it } from 'vitest';
import { isCaptureRequest } from './messages';

describe('isCaptureRequest', () => {
  it('accepts a valid visible PNG request', () => {
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'png' })).toBe(true);
  });

  it('rejects malformed and oversized requests', () => {
    expect(isCaptureRequest(null)).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: '', format: 'png' })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'x'.repeat(129), format: 'png' })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'jpeg' })).toBe(false);
  });
});
