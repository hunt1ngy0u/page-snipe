import { describe, expect, it } from 'vitest';
import { createScreenshotFilename, sanitizeFilenameSegment } from './filename.service';

describe('sanitizeFilenameSegment', () => {
  it('removes reserved characters and normalizes whitespace', () => {
    expect(sanitizeFilenameSegment('my / weird: site', 'page')).toBe('my-weird-site');
  });

  it('uses a fallback when the segment is empty', () => {
    expect(sanitizeFilenameSegment('...///', 'page')).toBe('page');
  });

  it('limits segment length', () => {
    expect(sanitizeFilenameSegment('a'.repeat(100), 'page', 20)).toHaveLength(20);
  });
});

describe('createScreenshotFilename', () => {
  it('uses hostname and local sortable timestamp without URL details', () => {
    const date = new Date(2026, 11, 20, 9, 5, 7);
    expect(createScreenshotFilename('example.com', date)).toBe('page-snipe_example.com_2026-12-20_09-05-07.png');
  });

  it('uses a generic host fallback', () => {
    expect(createScreenshotFilename(undefined, new Date(2026, 0, 2, 3, 4, 5))).toBe('page-snipe_page_2026-01-02_03-04-05.png');
  });

  it('includes a sanitized optional mode label', () => {
    expect(createScreenshotFilename('example.com', new Date(2026, 11, 20, 9, 5, 7), 'area')).toBe(
      'page-snipe_example.com_area_2026-12-20_09-05-07.png',
    );
  });

  it('uses .jpg extension for jpeg format', () => {
    expect(createScreenshotFilename('example.com', new Date(2026, 11, 20, 9, 5, 7), undefined, 'jpeg')).toBe(
      'page-snipe_example.com_2026-12-20_09-05-07.jpg',
    );
    expect(createScreenshotFilename('example.com', new Date(2026, 11, 20, 9, 5, 7), 'area', 'jpeg')).toBe(
      'page-snipe_example.com_area_2026-12-20_09-05-07.jpg',
    );
  });
});
