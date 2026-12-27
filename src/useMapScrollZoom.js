import { useEffect, useRef } from 'react';

export function useMapScrollZoom(ref, onZoom, enabled = true) {
  const pinch = useRef(null);

  useEffect(() => {
    const viewport = ref.current;
    if (!viewport || !enabled) return undefined;

    function wheel(event) {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
      onZoom(
        Math.exp(-Math.max(-240, Math.min(240, event.deltaY * unit)) / 420),
        event.clientX,
        event.clientY,
      );
    }

    function touch(event) {
      if (event.touches.length !== 2) {
        pinch.current = null;
        return;
      }
      const [a, b] = event.touches;
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (distance <= 0) return;
      event.preventDefault();
      if (pinch.current)
        onZoom(distance / pinch.current, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      pinch.current = distance;
    }

    viewport.addEventListener('wheel', wheel, { passive: false });
    viewport.addEventListener('touchstart', touch, { passive: false });
    viewport.addEventListener('touchmove', touch, { passive: false });
    viewport.addEventListener('touchend', touch);
    viewport.addEventListener('touchcancel', touch);
    return () => {
      viewport.removeEventListener('wheel', wheel);
      viewport.removeEventListener('touchstart', touch);
      viewport.removeEventListener('touchmove', touch);
      viewport.removeEventListener('touchend', touch);
      viewport.removeEventListener('touchcancel', touch);
    };
  }, [ref, onZoom, enabled]);

  return pinch;
}
