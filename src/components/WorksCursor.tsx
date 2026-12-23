import React, {useEffect, useRef, useState} from 'react';

interface WorksCursorProps {
  active: boolean;
}

/**
 * Desktop-only floating circular cursor displayed while hovering Works thumbnails.
 * Uses pointer-events: none and compositor-only transform interpolation so clicks
 * and scrolling are never interrupted. Automatically disabled on touch devices.
 */
export const WorksCursor: React.FC<WorksCursorProps> = ({active}) => {
  const [canHover, setCanHover] = useState(false);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({x: -200, y: -200});
  const currentRef = useRef({x: -200, y: -200});
  const hasMovedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!canHover) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyTransform = (x: number, y: number) => {
      const el = cursorRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };

    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;

      if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        applyTransform(cur.x, cur.y);
        rafRef.current = null;
        return;
      }

      cur.x += dx * 0.22;
      cur.y += dy * 0.22;
      applyTransform(cur.x, cur.y);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;

      if (!hasMovedRef.current || prefersReduced) {
        hasMovedRef.current = true;
        currentRef.current.x = e.clientX;
        currentRef.current.y = e.clientY;
        applyTransform(e.clientX, e.clientY);
        return;
      }

      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onPointerMove, {passive: true});
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [canHover]);

  if (!canHover) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-40 flex h-[86px] w-[86px] items-center justify-center rounded-full border border-[#C9A85B]/85 bg-[#060911]/55 backdrop-blur-[3px] transition-opacity duration-200 ease-out will-change-transform ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
      style={{
        transform: 'translate3d(-200px, -200px, 0) translate(-50%, -50%)',
      }}
    >
      <span
        className={`text-center font-[family-name:var(--font-body)] text-[9.5px] font-medium uppercase leading-[1.28] tracking-[0.18em] text-[#F4F0E8] transition-transform duration-200 ease-out ${
          active ? 'scale-100' : 'scale-75'
        }`}
      >
        View
        <br />
        Project
      </span>
    </div>
  );
};
