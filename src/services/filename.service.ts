import type { CaptureFormat } from '../shared/messages';

const INVALID_FILENAME_CHARACTERS = '\\/:*?"<>|';

function replaceInvalidFilenameCharacters(value: string): string {
  return Array.from(value, (character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f || INVALID_FILENAME_CHARACTERS.includes(character)
      ? '-'
      : character;
  }).join('');
}

export function sanitizeFilenameSegment(value: string, fallback: string, maxLength = 80): string {
  const sanitized = replaceInvalidFilenameCharacters(value)
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, maxLength)
    .replace(/[-.]+$/g, '');

  return sanitized || fallback;
}

export function createScreenshotFilename(
  hostname: string | undefined,
  date = new Date(),
  label?: string,
  format: CaptureFormat = 'png',
): string {
  const host = sanitizeFilenameSegment(hostname ?? '', 'page', 80).toLowerCase();
  const timestamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-') + '_' + [
    String(date.getHours()).padStart(2, '0'),
    String(date.getMinutes()).padStart(2, '0'),
    String(date.getSeconds()).padStart(2, '0'),
  ].join('-');
  const suffix = label ? `_${sanitizeFilenameSegment(label, 'capture', 24).toLowerCase()}` : '';
  const extension = format === 'jpeg' ? 'jpg' : 'png';

  return `page-snipe_${host}${suffix}_${timestamp}.${extension}`;
}
