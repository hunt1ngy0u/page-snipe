import { captureSelectedArea, captureVisible, startAreaSelection } from './capture';
import { isAreaSelectionMessage, isCaptureRequest, type CaptureRequest } from '../shared/messages';

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (isCaptureRequest(message)) {
    const handler = message.type === 'START_AREA_SELECTION'
      ? startAreaSelection(message.requestId)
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
  if (command === 'capture-visible') {
    const request: CaptureRequest = {
      type: 'CAPTURE_VISIBLE',
      requestId: crypto.randomUUID(),
      format: 'png',
    };
    void captureVisible(request);
  } else if (command === 'capture-selected') {
    void startAreaSelection(crypto.randomUUID());
  }
});
