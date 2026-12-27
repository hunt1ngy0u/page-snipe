import { isCaptureFormat, isValidJpegQuality, type CaptureFormat } from '../shared/messages';

export const DEFAULT_JPEG_QUALITY = 90;
export const MIN_JPEG_QUALITY = 10;
export const MAX_JPEG_QUALITY = 100;

export type CaptureSettings = {
  format: CaptureFormat;
  jpegQuality: number;
};

export const DEFAULT_CAPTURE_SETTINGS: CaptureSettings = {
  format: 'png',
  jpegQuality: DEFAULT_JPEG_QUALITY,
};

const STORAGE_KEY = 'captureSettings';

export function normalizeJpegQuality(quality: unknown): number {
  if (typeof quality !== 'number' || !Number.isFinite(quality)) {
    return DEFAULT_JPEG_QUALITY;
  }
  const rounded = Math.round(quality);
  if (rounded < MIN_JPEG_QUALITY) return MIN_JPEG_QUALITY;
  if (rounded > MAX_JPEG_QUALITY) return MAX_JPEG_QUALITY;
  return isValidJpegQuality(rounded) ? rounded : DEFAULT_JPEG_QUALITY;
}

export function normalizeCaptureSettings(value: unknown): CaptureSettings {
  if (typeof value !== 'object' || value === null) {
    return { ...DEFAULT_CAPTURE_SETTINGS };
  }
  const candidate = value as Record<string, unknown>;
  return {
    format: isCaptureFormat(candidate.format) ? candidate.format : DEFAULT_CAPTURE_SETTINGS.format,
    jpegQuality: normalizeJpegQuality(candidate.jpegQuality),
  };
}

export async function loadCaptureSettings(): Promise<CaptureSettings> {
  try {
    const storage = globalThis.chrome?.storage?.local;
    if (!storage) return { ...DEFAULT_CAPTURE_SETTINGS };
    const stored = await storage.get(STORAGE_KEY);
    return normalizeCaptureSettings(stored?.[STORAGE_KEY]);
  } catch {
    return { ...DEFAULT_CAPTURE_SETTINGS };
  }
}

export async function saveCaptureSettings(settings: CaptureSettings): Promise<CaptureSettings> {
  const normalized = normalizeCaptureSettings(settings);
  try {
    const storage = globalThis.chrome?.storage?.local;
    if (storage) {
      await storage.set({ [STORAGE_KEY]: normalized });
    }
  } catch {
    // Ignore storage write errors so capture continues to work.
  }
  return normalized;
}
