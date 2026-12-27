import { captureSelectedArea, captureVisible, startAreaSelection } from './capture';
import { loadCaptureSettings } from '../services/settings.service';
import { isAreaSelectionMessage, isCaptureRequest, type CaptureRequest } from '../shared/messages';

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (isCaptureRequest(message)) {
    const handler = message.type === 'START_AREA_SELECTION'
      ? startAreaSelection(message.requestId, message.format, message.quality)
      : captureVisible(message);

    void handler.then(sendResponse).catch(() => {
      sendResponse({
        type: 'CAPTURE_FAILURE',
        requestId: message.requestId,
        error: { code: 'UNKNOWN', message: 'Something went wrong. Please try again.' },
      });
    });
    return true;
  }

  if (isAreaSelectionMessage(message)) {
    if (message.type === 'AREA_SELECTION_CANCELLED') {
      sendResponse({ type: 'SELECTION_CANCELLED', requestId: message.requestId });
      return false;
    }

    void captureSelectedArea(message, sender.tab).then(sendResponse).catch(() => {
      sendResponse({
        type: 'CAPTURE_FAILURE',
        requestId: message.requestId,
        error: { code: 'UNKNOWN', message: 'Something went wrong. Please try again.' },
      });
    });
    return true;
  }

  return false;
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'capture-visible' && command !== 'capture-selected') return;

  void loadCaptureSettings().then((settings) => {
    const quality = settings.format === 'jpeg' ? settings.jpegQuality : undefined;
    if (command === 'capture-visible') {
      const request: CaptureRequest = {
        type: 'CAPTURE_VISIBLE',
        requestId: crypto.randomUUID(),
        format: settings.format,
        ...(quality !== undefined ? { quality } : {}),
      };
      return captureVisible(request);
    }
    return startAreaSelection(crypto.randomUUID(), settings.format, quality);
  });
});
