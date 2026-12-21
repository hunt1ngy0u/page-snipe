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

  it('starts area selection and closes the popup on success', async () => {
    const closeSpy = vi.spyOn(window, 'close').mockImplementation(() => undefined);
    sendMessage.mockResolvedValue({
      type: 'SELECTION_STARTED',
      requestId: 'request-2',
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Capture selected area' }));

    await waitFor(() => expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({
      type: 'START_AREA_SELECTION',
      format: 'png',
    })));
    await waitFor(() => expect(closeSpy).toHaveBeenCalledTimes(1));
    closeSpy.mockRestore();
  });

  it('shows an error when area selection cannot start on a restricted page', async () => {
    sendMessage.mockResolvedValue({
      type: 'CAPTURE_FAILURE',
      requestId: 'request-3',
      error: { code: 'UNSUPPORTED_PAGE', message: "This page can't be captured. Try a regular website tab." },
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Capture selected area' }));

    expect(await screen.findByText("This page can't be captured. Try a regular website tab.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Capture selected area' })).toBeEnabled());
  });

  it('switches to JPEG, adjusts quality, and sends format and quality on capture', async () => {
    const storageGet = vi.fn().mockResolvedValue({});
    const storageSet = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        runtime: { sendMessage },
        storage: { local: { get: storageGet, set: storageSet } },
      },
    });
    sendMessage.mockResolvedValue({
      type: 'CAPTURE_SUCCESS',
      requestId: 'request-4',
      downloadId: 15,
      filename: 'page-snipe_example.com_2026-12-21_10-00-00.jpg',
    });

    render(<App />);
    expect(screen.queryByRole('slider', { name: 'JPEG quality' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'JPEG' }));
    const slider = screen.getByRole('slider', { name: 'JPEG quality' });
    expect(slider).toHaveValue('90');

    fireEvent.change(slider, { target: { value: '75' } });
    expect(screen.getByText('75%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Capture visible area' }));

    await waitFor(() => expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({
      type: 'CAPTURE_VISIBLE',
      format: 'jpeg',
      quality: 75,
    })));
    expect(storageSet).toHaveBeenLastCalledWith({
      captureSettings: { format: 'jpeg', jpegQuality: 75 },
    });
  });
});
