import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';

/** Distance in px past which a release changes the photo. */
const DISTANCE = 64;
/** A quick flick (px/ms) changes the photo even over a shorter distance. */
const FLICK = 0.5;
const FLICK_MIN_DISTANCE = 24;
/** Movement in px before the gesture is read as horizontal or vertical. */
const AXIS_LOCK = 8;
/** Distance in px at which the photo reaches its lowest opacity while dragged. */
const FADE_DISTANCE = 400;

type Options = {
  onPrevious: () => void;
  onNext: () => void;
  disabled?: boolean;
};

/**
 * Horizontal swipe for touch, pen and mouse. Spread `handlers` on the area that
 * listens and `style` on the element that follows the finger. Vertical movement
 * is left to the browser (pan-y), so scrolling still works.
 */
export const useSwipe = ({ onPrevious, onNext, disabled }: Options) => {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const horizontal = useRef(false);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const finish = (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
    const s = start.current;

    start.current = null;

    if (!s || !horizontal.current) return;

    horizontal.current = false;
    setDragging(false);
    setOffset(0);

    if (cancelled) return;

    const dx = e.clientX - s.x;
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - s.t);

    if (Math.abs(dx) < DISTANCE && !(speed >= FLICK && Math.abs(dx) > FLICK_MIN_DISTANCE)) return;

    if (dx < 0) onNext();
    else onPrevious();
  };

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (disabled || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;

      start.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      horizontal.current = false;
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const s = start.current;

      if (!s) return;

      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;

      if (!horizontal.current) {
        if (Math.abs(dx) < AXIS_LOCK && Math.abs(dy) < AXIS_LOCK) return;

        if (Math.abs(dy) > Math.abs(dx)) {
          start.current = null;

          return;
        }

        horizontal.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
      }

      setOffset(dx);
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, false),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e, true),
  };

  const style: CSSProperties = {
    translate: `${offset}px 0`,
    opacity: 1 - Math.min(Math.abs(offset) / FADE_DISTANCE, 0.4),
    transition: dragging ? 'none' : 'translate 250ms ease-out, opacity 250ms ease-out',
  };

  return { handlers, style, dragging };
};
