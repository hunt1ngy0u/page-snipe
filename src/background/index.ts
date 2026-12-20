import { captureVisible } from './capture';
import { isCaptureRequest, type CaptureRequest } from '../shared/messages';

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isCaptureRequest(message)) return false;

  void captureVisible(message).then(sendResponse).catch(() => {
    sendResponse({
      type: 'CAPTURE_FAILURE',
      requestId: message.requestId,
      error: { code: 'UNKNOWN', message: 'Something went wrong. Please try again.' },
    });
  });
  return true;
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'capture-visible') return;
  const request: CaptureRequest = {
    type: 'CAPTURE_VISIBLE',
    requestId: crypto.randomUUID(),
    format: 'png',
  };
  void captureVisible(request);
});
