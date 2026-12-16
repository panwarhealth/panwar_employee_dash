import { useEffect, useState, type DragEvent, type ReactNode } from 'react';

const blank = new Image();
blank.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

interface Ghost {
  content: ReactNode;
  width: number;
  dx: number;
  dy: number;
}

export function useDragGhost() {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!ghost) return;
    const onOver = (e: globalThis.DragEvent) => setPos({ x: e.clientX, y: e.clientY });
    const onEnd = () => {
      setGhost(null);
      setPos(null);
    };
    document.addEventListener('dragover', onOver);
    document.addEventListener('dragend', onEnd);
    document.addEventListener('drop', onEnd);
    return () => {
      document.removeEventListener('dragover', onOver);
      document.removeEventListener('dragend', onEnd);
      document.removeEventListener('drop', onEnd);
    };
  }, [ghost]);

  const start = (e: DragEvent, content: ReactNode) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    e.dataTransfer.setDragImage(blank, 0, 0);
    setGhost({ content, width: rect.width, dx: e.clientX - rect.left, dy: e.clientY - rect.top });
    setPos({ x: e.clientX, y: e.clientY });
  };

  const layer =
    ghost && pos ? (
      <div
        className="pointer-events-none fixed left-0 top-0 z-50 rounded-[6px] shadow-[0_10px_24px_rgba(30,10,45,0.35)]"
        style={{ width: ghost.width, transform: `translate(${pos.x - ghost.dx}px, ${pos.y - ghost.dy}px) rotate(3deg)` }}
      >
        {ghost.content}
      </div>
    ) : null;

  return { start, layer };
}
