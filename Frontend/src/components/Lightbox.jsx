import { useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function Lightbox({ src, onClose }) {
  const [t, setT] = useState({ s: 1, x: 0, y: 0 });
  const ref = useRef(null);
  const gesture = useRef({ d0: 0, s0: 1, px: 0, py: 0, lastTap: 0, moved: false });

  const apply = (v) => setT(v);
  const dist = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);

  const onTouchStart = (e) => {
    const g = gesture.current;
    g.moved = false;
    if (e.touches.length === 2) {
      g.d0 = dist(e);
      g.s0 = t.s;
    } else {
      g.px = e.touches[0].clientX - t.x;
      g.py = e.touches[0].clientY - t.y;
    }
  };

  const onTouchMove = (e) => {
    const g = gesture.current;
    g.moved = true;
    if (e.touches.length === 2) {
      const s = Math.min(5, Math.max(1, (g.s0 * dist(e)) / g.d0));
      apply({ ...t, s });
    } else if (t.s > 1) {
      apply({ ...t, x: e.touches[0].clientX - g.px, y: e.touches[0].clientY - g.py });
    }
  };

  const onTouchEnd = (e) => {
    const g = gesture.current;
    if (t.s <= 1 && (t.x || t.y)) apply({ ...t, s: 1, x: 0, y: 0 });
    if (g.moved || e.touches.length) return;
    const now = Date.now();
    if (now - g.lastTap < 300) {
      apply({ ...t, s: t.s > 1 ? 1 : 2.5, x: 0, y: 0 });
    }
    g.lastTap = now;
  };

  const onDoubleClick = () => apply({ ...t, s: t.s > 1 ? 1 : 2.5, x: 0, y: 0 });

  return (
    <div
      ref={ref}
      className="lightbox-open fixed inset-0 z-30 grid touch-none place-items-center overflow-hidden bg-black"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onDoubleClick={onDoubleClick}
      onClick={(e) => {
        if (e.target.closest('.lbx') || (t.s === 1 && e.target === e.currentTarget)) onClose();
      }}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className="max-h-screen max-w-[100vw] object-contain will-change-transform"
        style={{ transform: `translate(${t.x}px,${t.y}px) scale(${t.s})`, transformOrigin: 'center' }}
      />
      <button
        className="lbx absolute right-3 top-[calc(12px+var(--st))] grid h-[46px] w-[46px] place-items-center rounded-full bg-[rgba(40,40,40,.85)] text-white"
        aria-label="close"
        onClick={onClose}
      >
        <Icon name="x" />
      </button>
    </div>
  );
}
