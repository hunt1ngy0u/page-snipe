import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const sendMessage = vi.fn();

beforeEach(() => {
  sendMessage.mockReset();
  Object.defineProperty(globalThis, 'chrome', {
    configurable: true,
    value: { runtime: { sendMessage } },
  });
});

describe('Page Snipe popup', () => {
  it('shows the saved state after Chrome starts the download', async () => {
    sendMessage.mockResolvedValue({
      type: 'CAPTURE_SUCCESS',
      requestId: 'request-1',
      downloadId: 12,
      filename: 'page-snipe_example.com_2026-12-20_10-00-00.png',
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Capture visible area' }));

    expect(await screen.findByText('Screenshot saved')).toBeInTheDocument();
    expect(screen.getByText('page-snipe_example.com_2026-12-20_10-00-00.png')).toBeInTheDocument();
  });

  it('shows a clear error and re-enables the action', async () => {
    sendMessage.mockResolvedValue({
      type: 'CAPTURE_FAILURE',
      requestId: 'request-1',
      error: { code: 'UNSUPPORTED_PAGE', message: "This page can't be captured. Try a regular website tab." },
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Capture visible area' }));

    expect(await screen.findByText("This page can't be captured. Try a regular website tab.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Capture visible area' })).toBeEnabled());
  });

  it('prevents duplicate activation while a request is pending', async () => {
    let resolveRequest: ((value: unknown) => void) | undefined;
    sendMessage.mockImplementation(() => new Promise((resolve) => { resolveRequest = resolve; }));

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Capture visible area' }));
    expect(screen.getByRole('button', { name: 'Capturing…' })).toBeDisabled();
    expect(sendMessage).toHaveBeenCalledTimes(1);

    resolveRequest?.({ type: 'CAPTURE_FAILURE', requestId: 'request-1', error: { code: 'UNKNOWN', message: 'Try again.' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Capture visible area' })).toBeEnabled());
  });
});
