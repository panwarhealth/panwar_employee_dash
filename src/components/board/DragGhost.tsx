import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';

const blank = new Image();
blank.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

interface Ghost {
  content: ReactNode;
  width: number;
  dx: number;
  dy: number;
  x: number;
  y: number;
}

const place = (el: HTMLElement, g: Ghost, x: number, y: number) => {
  el.style.transform = `translate(${x - g.dx}px, ${y - g.dy}px) rotate(3deg)`;
};

export function useDragGhost() {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ghost) return;
    let frame = 0;
    let x = ghost.x;
    let y = ghost.y;
    const onOver = (e: globalThis.DragEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (el.current) place(el.current, ghost, x, y);
      });
    };
    const onEnd = () => setGhost(null);
    document.addEventListener('dragover', onOver, true);
    document.addEventListener('dragend', onEnd);
    document.addEventListener('drop', onEnd);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('dragover', onOver, true);
      document.removeEventListener('dragend', onEnd);
      document.removeEventListener('drop', onEnd);
    };
  }, [ghost]);

  const start = useCallback((e: DragEvent, content: ReactNode) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    e.dataTransfer.setDragImage(blank, 0, 0);
    setGhost({ content, width: rect.width, dx: e.clientX - rect.left, dy: e.clientY - rect.top, x: e.clientX, y: e.clientY });
  }, []);

  const layer = ghost ? (
    <div
      ref={el}
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-[6px] shadow-[0_10px_24px_rgba(30,10,45,0.35)] will-change-transform"
      style={{
        width: ghost.width,
        transform: `translate(${ghost.x - ghost.dx}px, ${ghost.y - ghost.dy}px) rotate(3deg)`,
      }}
    >
      {ghost.content}
    </div>
  ) : null;

  return { start, layer };
}
