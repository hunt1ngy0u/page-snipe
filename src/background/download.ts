import { createCroppedScreenshotObjectUrl, createScreenshotObjectUrl, revokeScreenshotObjectUrl } from './offscreen';
import type { CaptureFormat, SelectionRect } from '../shared/messages';

export async function downloadScreenshot(
  dataUrl: string,
  filename: string,
  requestId: string,
  format: CaptureFormat,
  selection?: SelectionRect,
  quality?: number,
): Promise<number> {
  const objectUrl = selection
    ? await createCroppedScreenshotObjectUrl(dataUrl, requestId, selection, format, quality)
    : await createScreenshotObjectUrl(dataUrl, requestId, format);
  let downloadId: number | undefined;
  let completedBeforeId: number | undefined;

  const cleanup = () => {
    chrome.downloads.onChanged.removeListener(onDownloadChanged);
    revokeScreenshotObjectUrl(requestId);
  };

  const onDownloadChanged = (delta: chrome.downloads.DownloadDelta) => {
    if (!delta.state?.current || delta.state.current === 'in_progress') return;
    if (downloadId === undefined) {
      completedBeforeId = delta.id;
      return;
    }
    if (delta.id === downloadId) cleanup();
  };

  chrome.downloads.onChanged.addListener(onDownloadChanged);
  try {
    downloadId = await chrome.downloads.download({
      url: objectUrl,
      filename,
      saveAs: false,
      conflictAction: 'uniquify',
    });
    if (completedBeforeId === downloadId) cleanup();
    return downloadId;
  } catch (error) {
    chrome.downloads.onChanged.removeListener(onDownloadChanged);
    revokeScreenshotObjectUrl(requestId);
    throw error;
  }
}
