(() => {
  const HOST_ID = 'page-snipe-selection-host';
  const MIN_SELECTION_PX = 4;

  type BeginSelectionMessage = {
    target: 'content';
    type: 'BEGIN_SELECTION';
    requestId: string;
  };

  type OverlayController = {
    destroy: () => void;
  };

  const globalState = globalThis as typeof globalThis & {
    __pageSnipeOverlay?: OverlayController;
    __pageSnipeListenerBound?: boolean;
  };

  function isBeginSelectionMessage(value: unknown): value is BeginSelectionMessage {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Record<string, unknown>;
    return candidate.target === 'content'
      && candidate.type === 'BEGIN_SELECTION'
      && typeof candidate.requestId === 'string'
      && candidate.requestId.length > 0
      && candidate.requestId.length <= 128;
  }

  function waitTwoFrames(): Promise<void> {
    return new Promise((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    });
  }

  function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
  }

  function mountOverlay(requestId: string): void {
    globalState.__pageSnipeOverlay?.destroy();
    document.getElementById(HOST_ID)?.remove();

    const host = document.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('aria-label', 'Page Snipe area selection overlay');
    host.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647;';

    const shadow = host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .backdrop {
        position: fixed;
        inset: 0;
        cursor: crosshair;
        user-select: none;
        touch-action: none;
        background: rgba(15, 23, 42, 0.34);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .backdrop.is-selecting {
        background: transparent;
      }
      .hint {
        position: fixed;
        top: 16px;
        left: 50%;
        transform: translateX(-50%);
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(24, 24, 27, 0.9);
        color: #f4f4f5;
        font-size: 12px;
        font-weight: 500;
        line-height: 1.3;
        letter-spacing: -0.01em;
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
        pointer-events: none;
        white-space: nowrap;
      }
      .selection-box {
        position: fixed;
        display: none;
        border: 2px solid #10a37f;
        border-radius: 2px;
        box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.42);
        pointer-events: none;
      }
      .dimensions {
        position: fixed;
        display: none;
        padding: 3px 7px;
        border-radius: 5px;
        background: #10a37f;
        color: #ffffff;
        font-size: 11px;
        font-weight: 600;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        pointer-events: none;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
      }
    `;

    const backdrop = document.createElement('div');
    backdrop.className = 'backdrop';
    backdrop.setAttribute('role', 'application');
    backdrop.setAttribute('aria-label', 'Drag to select screenshot area. Press Escape to cancel.');

    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = 'Drag to select an area · Esc to cancel';

    const selectionBox = document.createElement('div');
    selectionBox.className = 'selection-box';

    const dimensions = document.createElement('div');
    dimensions.className = 'dimensions';

    shadow.append(style, backdrop, hint, selectionBox, dimensions);
    (document.documentElement || document.body).appendChild(host);

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let activePointerId: number | null = null;
    let destroyed = false;

    const previousOverflow = document.documentElement.style.userSelect;
    document.documentElement.style.userSelect = 'none';

    function updateBox(x: number, y: number, width: number, height: number): void {
      selectionBox.style.display = 'block';
      selectionBox.style.left = `${x}px`;
      selectionBox.style.top = `${y}px`;
      selectionBox.style.width = `${width}px`;
      selectionBox.style.height = `${height}px`;

      dimensions.style.display = 'block';
      dimensions.textContent = `${Math.round(width)} × ${Math.round(height)} px`;
      const badgeTop = y >= 28 ? y - 26 : y + height + 6;
      const badgeLeft = clamp(x, 6, Math.max(6, window.innerWidth - 96));
      dimensions.style.top = `${clamp(badgeTop, 6, Math.max(6, window.innerHeight - 26))}px`;
      dimensions.style.left = `${badgeLeft}px`;
    }

    function sendCancel(): void {
      void chrome.runtime.sendMessage({
        type: 'AREA_SELECTION_CANCELLED',
        requestId,
      }).catch(() => undefined);
    }

    function destroy(): void {
      if (destroyed) return;
      destroyed = true;
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      document.documentElement.style.userSelect = previousOverflow;
      host.remove();
      if (globalState.__pageSnipeOverlay?.destroy === destroy) {
        globalState.__pageSnipeOverlay = undefined;
      }
    }

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      destroy();
      sendCancel();
    }

    function onPointerDown(event: PointerEvent): void {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      isDragging = true;
      activePointerId = event.pointerId;
      startX = clamp(event.clientX, 0, window.innerWidth);
      startY = clamp(event.clientY, 0, window.innerHeight);
      backdrop.classList.add('is-selecting');
      backdrop.setPointerCapture?.(event.pointerId);
      updateBox(startX, startY, 0, 0);
    }

    function onPointerMove(event: PointerEvent): void {
      if (!isDragging || (activePointerId !== null && event.pointerId !== activePointerId)) return;
      event.preventDefault();
      const currentX = clamp(event.clientX, 0, window.innerWidth);
      const currentY = clamp(event.clientY, 0, window.innerHeight);
      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const width = Math.abs(currentX - startX);
      const height = Math.abs(currentY - startY);
      updateBox(x, y, width, height);
    }

    function onPointerUp(event: PointerEvent): void {
      if (!isDragging || (activePointerId !== null && event.pointerId !== activePointerId)) return;
      event.preventDefault();
      event.stopPropagation();
      isDragging = false;
      activePointerId = null;

      const endX = clamp(event.clientX, 0, window.innerWidth);
      const endY = clamp(event.clientY, 0, window.innerHeight);
      const x = Math.min(startX, endX);
      const y = Math.min(startY, endY);
      const width = Math.abs(endX - startX);
      const height = Math.abs(endY - startY);

      if (width < MIN_SELECTION_PX || height < MIN_SELECTION_PX) {
        selectionBox.style.display = 'none';
        dimensions.style.display = 'none';
        backdrop.classList.remove('is-selecting');
        hint.textContent = 'Drag a larger area · Esc to cancel';
        return;
      }

      const selection = {
        x,
        y,
        width,
        height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
      };

      destroy();

      void waitTwoFrames().then(() =>
        chrome.runtime.sendMessage({
          type: 'AREA_SELECTED',
          requestId,
          format: 'png',
          selection,
        }).catch(() => undefined),
      );
    }

    function onPointerCancel(): void {
      if (!isDragging) return;
      destroy();
      sendCancel();
    }

    window.addEventListener('keydown', onKeyDown, true);
    backdrop.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    globalState.__pageSnipeOverlay = { destroy };
  }

  if (!globalState.__pageSnipeListenerBound) {
    globalState.__pageSnipeListenerBound = true;
    chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
      if (!isBeginSelectionMessage(message)) return false;
      mountOverlay(message.requestId);
      sendResponse({ type: 'OVERLAY_READY', requestId: message.requestId });
      return false;
    });
  }
})();
