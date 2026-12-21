import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_CAPTURE_SETTINGS,
  DEFAULT_JPEG_QUALITY,
  loadCaptureSettings,
  MAX_JPEG_QUALITY,
  MIN_JPEG_QUALITY,
  normalizeCaptureSettings,
  normalizeJpegQuality,
  saveCaptureSettings,
} from './settings.service';

describe('normalizeJpegQuality', () => {
  it('clamps out-of-range values and rounds decimals', () => {
    expect(normalizeJpegQuality(5)).toBe(MIN_JPEG_QUALITY);
    expect(normalizeJpegQuality(150)).toBe(MAX_JPEG_QUALITY);
    expect(normalizeJpegQuality(82.6)).toBe(83);
  });

  it('falls back to default for non-numeric or NaN values', () => {
    expect(normalizeJpegQuality('90')).toBe(DEFAULT_JPEG_QUALITY);
    expect(normalizeJpegQuality(Number.NaN)).toBe(DEFAULT_JPEG_QUALITY);
  });
});

describe('normalizeCaptureSettings', () => {
  it('returns defaults for invalid payloads', () => {
    expect(normalizeCaptureSettings(null)).toEqual(DEFAULT_CAPTURE_SETTINGS);
    expect(normalizeCaptureSettings({ format: 'webp', jpegQuality: 75 })).toEqual({
      format: 'png',
      jpegQuality: 75,
    });
  });
});

describe('capture settings storage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads and saves normalized settings via chrome.storage.local', async () => {
    const get = vi.fn().mockResolvedValue({ captureSettings: { format: 'jpeg', jpegQuality: 85 } });
    const set = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: { storage: { local: { get, set } } },
    });

    await expect(loadCaptureSettings()).resolves.toEqual({ format: 'jpeg', jpegQuality: 85 });

    await expect(saveCaptureSettings({ format: 'jpeg', jpegQuality: 105 })).resolves.toEqual({
      format: 'jpeg',
      jpegQuality: 100,
    });
    expect(set).toHaveBeenCalledWith({ captureSettings: { format: 'jpeg', jpegQuality: 100 } });
  });

  it('falls back to defaults when chrome.storage is unavailable', async () => {
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {},
    });

    await expect(loadCaptureSettings()).resolves.toEqual(DEFAULT_CAPTURE_SETTINGS);
  });
});
