import { describe, expect, it } from 'vitest';
import { isAreaSelectionMessage, isCaptureRequest, isSelectionRect } from './messages';

describe('isCaptureRequest', () => {
  it('accepts valid visible and selected-area PNG and JPEG requests', () => {
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'png' })).toBe(true);
    expect(isCaptureRequest({ type: 'START_AREA_SELECTION', requestId: 'request-2', format: 'png' })).toBe(true);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-3', format: 'jpeg', quality: 85 })).toBe(true);
    expect(isCaptureRequest({ type: 'START_AREA_SELECTION', requestId: 'request-4', format: 'jpeg', quality: 90 })).toBe(true);
  });

  it('rejects malformed, oversized, and invalid-quality requests', () => {
    expect(isCaptureRequest(null)).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: '', format: 'png' })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'x'.repeat(129), format: 'png' })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'webp' })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'png', quality: 80 })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'jpeg', quality: 0 })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'jpeg', quality: 101 })).toBe(false);
    expect(isCaptureRequest({ type: 'CAPTURE_VISIBLE', requestId: 'request-1', format: 'jpeg', quality: 85.5 })).toBe(false);
  });
});

describe('isSelectionRect', () => {
  const validRect = {
    x: 10,
    y: 20,
    width: 100,
    height: 80,
    viewportWidth: 1280,
    viewportHeight: 720,
    devicePixelRatio: 2,
  };

  it('accepts a valid selection rect', () => {
    expect(isSelectionRect(validRect)).toBe(true);
  });

  it('rejects negative coordinates, non-positive sizes, and out-of-viewport origins', () => {
    expect(isSelectionRect({ ...validRect, x: -1 })).toBe(false);
    expect(isSelectionRect({ ...validRect, width: 0 })).toBe(false);
    expect(isSelectionRect({ ...validRect, height: -5 })).toBe(false);
    expect(isSelectionRect({ ...validRect, x: 1280 })).toBe(false);
    expect(isSelectionRect({ ...validRect, y: 720 })).toBe(false);
    expect(isSelectionRect({ ...validRect, devicePixelRatio: 0 })).toBe(false);
    expect(isSelectionRect({ ...validRect, width: Number.NaN })).toBe(false);
  });
});

describe('isAreaSelectionMessage', () => {
  it('accepts valid AREA_SELECTED and AREA_SELECTION_CANCELLED messages', () => {
    expect(isAreaSelectionMessage({
      type: 'AREA_SELECTED',
      requestId: 'req-1',
      format: 'png',
      selection: {
        x: 10,
        y: 20,
        width: 100,
        height: 80,
        viewportWidth: 1280,
        viewportHeight: 720,
        devicePixelRatio: 1,
      },
    })).toBe(true);
    expect(isAreaSelectionMessage({ type: 'AREA_SELECTION_CANCELLED', requestId: 'req-1' })).toBe(true);
  });

  it('rejects invalid area selection messages', () => {
    expect(isAreaSelectionMessage({ type: 'AREA_SELECTED', requestId: 'req-1', format: 'png' })).toBe(false);
    expect(isAreaSelectionMessage({ type: 'AREA_SELECTION_CANCELLED', requestId: '' })).toBe(false);
  });
});
