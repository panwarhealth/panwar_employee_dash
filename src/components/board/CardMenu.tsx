import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMirror, archiveCard, getFolder, moveCard, removeMirror, type JbBoard, type JbTile } from '@/api/jobBoard';
import { errorText, useJbMutation } from '@/hooks/useJobBoard';
import { cardUrl } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';

export interface CardMenuTarget {
  tile: JbTile;
  listId: string;
  x: number;
  y: number;
}

export function CardMenu({
  target,
  board,
  tiles,
  onClose,
  onOpen,
  onDelete,
}: {
  target: CardMenuTarget;
  board: JbBoard;
  tiles: JbTile[];
  onClose: () => void;
  onOpen: (cardId: string) => void;
  onDelete: (tile: JbTile) => void;
}) {
  const { tile, listId } = target;
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ left: target.x, top: target.y });
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useJbMutation((action: () => Promise<unknown>) => action());

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setAt({
      left: Math.max(8, Math.min(target.x, window.innerWidth - el.offsetWidth - 8)),
      top: Math.max(8, Math.min(target.y, window.innerHeight - el.offsetHeight - 8)),
    });
  }, [target.x, target.y, picking]);

  useEffect(() => {
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('contextmenu', outside, true);
    document.addEventListener('wheel', outside, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', outside, true);
      document.removeEventListener('contextmenu', outside, true);
      document.removeEventListener('wheel', outside, true);
      document.removeEventListener('keydown', key);
    };
  }, [onClose]);

  const act = (action: () => Promise<unknown>) => {
    setError(null);
    run.mutate(action, { onSuccess: onClose, onError: (e) => setError(errorText(e)) });
  };

  const others = (list: string) => tiles.filter((t) => t.listId === list && t.id !== tile.id).length;
  const isOriginal = tile.listId === listId;
  const mine = board.lists.find((l) => l.personId === board.meId);
  const inMine = !!mine && tile.mirrorListIds.includes(mine.id);

  const openFolder = async () => {
    setError(null);
    const win = window.open('', '_blank');
    try {
      const folder = await getFolder(tile.id);
      if (win) win.location.href = folder.url;
      else window.open(folder.url, '_blank', 'noopener');
      onClose();
    } catch (e) {
      win?.close();
      setError(errorText(e));
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(cardUrl(tile.id));
    onClose();
  };

  return createPortal(
    <div
      ref={box}
      role="menu"
      onContextMenu={(e) => e.preventDefault()}
      style={at}
      className="fixed z-[55] w-60 overflow-hidden rounded-[10px] border border-[#e7e6eb] bg-white py-1 text-sm text-[#1f2020] shadow-[0_10px_30px_rgba(30,10,45,0.28)]"
    >
      {picking ? (
        <>
          <Item onClick={() => setPicking(false)}>
            <ChevronLeft className="h-4 w-4 text-[#6a6b6d]" />
            Move to list
          </Item>
          <Divider />
          <div className="max-h-[300px] overflow-y-auto">
            {board.lists
              .filter((l) => l.id !== tile.listId)
              .map((l) => (
                <Item key={l.id} disabled={run.isPending} onClick={() => act(() => moveCard(tile.id, l.id, others(l.id)))}>
                  {l.name}
                </Item>
              ))}
          </div>
        </>
      ) : (
        <>
          <Item
            onClick={() => {
              onOpen(tile.id);
              onClose();
            }}
          >
            Open card
          </Item>
          {tile.code && <Item onClick={() => void openFolder()}>Open job folder</Item>}
          <Item onClick={() => void copyLink()}>Copy link</Item>
          <Divider />
          <Item onClick={() => setPicking(true)}>
            <span className="flex-1">Move to list</span>
            <ChevronRight className="h-4 w-4 text-[#6a6b6d]" />
          </Item>
          {isOriginal && (
            <>
              <Item disabled={run.isPending} onClick={() => act(() => moveCard(tile.id, listId, 0))}>
                Move to top
              </Item>
              <Item disabled={run.isPending} onClick={() => act(() => moveCard(tile.id, listId, others(listId)))}>
                Move to bottom
              </Item>
            </>
          )}
          {mine && tile.listId !== mine.id && (
            <Item
              disabled={run.isPending}
              onClick={() => act(() => (inMine ? removeMirror(tile.id, mine.id) : addMirror(tile.id, mine.id)))}
            >
              {inMine ? 'Remove from my list' : 'Add to my list'}
            </Item>
          )}
          <Divider />
          <Item disabled={run.isPending} onClick={() => act(() => archiveCard(tile.id, true))}>
            Archive
          </Item>
          <Item
            danger
            onClick={() => {
              onDelete(tile);
              onClose();
            }}
          >
            Delete
          </Item>
        </>
      )}
      {error && <p className="border-t border-[#e7e6eb] px-3.5 py-2 text-[13px] text-[#a32117]">{error}</p>}
    </div>,
    document.body,
  );
}

function Item({
  children,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 px-3.5 py-2 text-left disabled:opacity-50',
        danger ? 'text-[#a32117] hover:bg-[#fdecea]' : 'hover:bg-[#f7f3fa]',
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="my-1 border-t border-[#e7e6eb]" />;
}
