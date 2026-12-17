import { memo, useCallback, useMemo, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { LOOK, createCard, moveCard, type JbBoard, type JbList, type JbLook, type JbPerson, type JbTile } from '@/api/jobBoard';
import { errorText, jbKeys, useJbMutation } from '@/hooks/useJobBoard';
import { listColour, peopleById, tilesInList } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { CardMenu, type CardMenuTarget } from './CardMenu';
import { CardTile } from './CardTile';
import { DeleteCardDialog } from './DeleteCardDialog';
import { useDragGhost } from './DragGhost';

interface Drop {
  listId: string;
  index: number;
}

export function BoardLists({
  board,
  tiles,
  look,
  search,
  onOpen,
  onCreated,
}: {
  board: JbBoard;
  tiles: JbTile[];
  look: JbLook;
  search: { text: string; isTag: boolean } | null;
  onOpen: (cardId: string) => void;
  onCreated: (cardId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [composing, setComposing] = useState<string | null>(null);
  const [menu, setMenu] = useState<CardMenuTarget | null>(null);
  const [deleting, setDeleting] = useState<JbTile | null>(null);
  const openMenu = useCallback((e: MouseEvent, tile: JbTile, listId: string) => {
    e.preventDefault();
    setMenu({ tile, listId, x: e.clientX, y: e.clientY });
  }, []);
  const closeMenu = useCallback(() => setMenu(null), []);
  const ghost = useDragGhost();
  const lists = useMemo(() => new Map(board.lists.map((l) => [l.id, l])), [board.lists]);
  const people = useMemo(() => peopleById(board.people), [board.people]);
  const shownByList = useMemo(() => new Map(board.lists.map((l) => [l.id, tilesInList(tiles, l.id)])), [board.lists, tiles]);
  const { mutate: moveTo } = useJbMutation(({ id, listId, index }: { id: string; listId: string; index: number }) =>
    moveCard(id, listId, index),
  );
  const startGhost = ghost.start;

  const live = useRef({ tiles, dragId, drop });
  live.current = { tiles, dragId, drop };

  const originals = useCallback(
    (listId: string) =>
      live.current.tiles
        .filter((t) => t.listId === listId && t.id !== live.current.dragId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [],
  );

  const setDropIfNew = useCallback((next: Drop) => {
    const d = live.current.drop;
    if (d?.listId === next.listId && d.index === next.index) return;
    live.current.drop = next;
    setDrop(next);
  }, []);

  const endDrag = useCallback(() => {
    setDragId(null);
    setDrop(null);
  }, []);

  const finishDrop = useCallback(() => {
    const { dragId: id, drop: target } = live.current;
    if (id && target) {
      queryClient.setQueryData<JbBoard>(jbKeys.board, (old) => {
        if (!old) return old;
        const moving = old.cards.find((c) => c.id === id);
        if (!moving) return old;
        const rest = old.cards.filter((c) => c.listId === target.listId && c.id !== id).sort((a, b) => a.sortOrder - b.sortOrder);
        rest.splice(target.index, 0, { ...moving, listId: target.listId });
        const order = new Map(rest.map((c, i) => [c.id, i]));
        return {
          ...old,
          cards: old.cards.map((c) =>
            order.has(c.id) ? { ...c, listId: target.listId, sortOrder: order.get(c.id)! } : c,
          ),
        };
      });
      moveTo({ id, listId: target.listId, index: target.index });
    }
    endDrag();
  }, [queryClient, moveTo, endDrag]);

  const overTile = useCallback(
    (e: DragEvent, listId: string, tile: JbTile) => {
      if (!live.current.dragId || tile.listId !== listId) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const index = originals(listId).findIndex((t) => t.id === tile.id);
      if (index < 0) return;
      setDropIfNew({ listId, index: e.clientY > rect.top + rect.height / 2 ? index + 1 : index });
    },
    [originals, setDropIfNew],
  );

  const overList = useCallback(
    (e: DragEvent, listId: string) => {
      if (!live.current.dragId) return;
      e.preventDefault();
      if (live.current.drop?.listId !== listId) setDropIfNew({ listId, index: originals(listId).length });
    },
    [originals, setDropIfNew],
  );

  const startDrag = useCallback(
    (e: DragEvent, tile: JbTile, listId: string) => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', tile.id);
      startGhost(e, <CardTile tile={tile} look={look} inList={listId} lists={lists} people={people} onOpen={() => {}} />);
      live.current.dragId = tile.id;
      setDragId(tile.id);
    },
    [startGhost, look, lists, people],
  );

  const pan = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-nopan], button, a, input, textarea')) return;
    e.preventDefault();
    const el = e.currentTarget;
    const startX = e.clientX;
    const startLeft = el.scrollLeft;
    const onMove = (m: globalThis.MouseEvent) => {
      el.scrollLeft = startLeft - (m.clientX - startX);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      onMouseDown={pan}
      className="flex min-h-0 flex-1 items-start gap-3 overflow-x-auto px-7 pb-8"
    >
      {board.lists.map((list, i) => {
        const shown = shownByList.get(list.id) ?? [];
        if (search && shown.length === 0) return null;
        return (
          <ListColumn
            key={list.id}
            list={list}
            index={i}
            shown={shown}
            look={look}
            search={search}
            lists={lists}
            people={people}
            dragId={dragId && shown.some((t) => t.id === dragId) ? dragId : null}
            dropIndex={drop?.listId === list.id ? drop.index : null}
            composing={composing === list.id}
            onComposing={setComposing}
            onOpen={onOpen}
            onCreated={onCreated}
            onMenu={openMenu}
            onStartDrag={search ? undefined : startDrag}
            onOverTile={overTile}
            onOverList={overList}
            onDrop={finishDrop}
            onEndDrag={endDrag}
          />
        );
      })}
      {ghost.layer}
      {menu && (
        <CardMenu target={menu} board={board} tiles={board.cards} onClose={closeMenu} onOpen={onOpen} onDelete={setDeleting} />
      )}
      {deleting && <DeleteCardDialog tile={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}

const ListColumn = memo(function ListColumn({
  list,
  index,
  shown,
  look,
  search,
  lists,
  people,
  dragId,
  dropIndex,
  composing,
  onComposing,
  onOpen,
  onCreated,
  onMenu,
  onStartDrag,
  onOverTile,
  onOverList,
  onDrop,
  onEndDrag,
}: {
  list: JbList;
  index: number;
  shown: JbTile[];
  look: JbLook;
  search: { text: string; isTag: boolean } | null;
  lists: Map<string, JbList>;
  people: Map<string, JbPerson>;
  dragId: string | null;
  dropIndex: number | null;
  composing: boolean;
  onComposing: (listId: string | null) => void;
  onOpen: (cardId: string) => void;
  onCreated: (cardId: string) => void;
  onMenu: (e: MouseEvent, tile: JbTile, listId: string) => void;
  onStartDrag?: (e: DragEvent, tile: JbTile, listId: string) => void;
  onOverTile: (e: DragEvent, listId: string, tile: JbTile) => void;
  onOverList: (e: DragEvent, listId: string) => void;
  onDrop: () => void;
  onEndDrag: () => void;
}) {
  const left = shown.reduce((a, t) => a + (t.stepsTotal - t.stepsDone), 0);
  const late = shown.filter((t) => t.stepsLate > 0).length;
  const quiet = look === LOOK.Quiet;
  const colour = listColour(index);
  let originalIndex = -1;

  return (
    <section
      onDragOver={(e) => onOverList(e, list.id)}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      className={cn(
        'box-border flex max-h-full w-[280px] flex-none flex-col gap-2',
        quiet ? 'rounded-[8px] bg-[#efeff1] p-2' : 'rounded-[10px] p-2.5',
      )}
      style={quiet ? undefined : { background: `color-mix(in srgb, ${colour} 24%, #f3eef7)` }}
    >
      <ListHead
        list={list}
        count={shown.length}
        left={left}
        late={late}
        quiet={quiet}
        colour={colour}
        onAdd={search ? undefined : () => onComposing(list.id)}
      />
      <div className="-ml-1 -mr-2 -mt-2 flex min-h-0 flex-col gap-2 overflow-y-auto overflow-x-hidden pb-2 pl-1 pr-2 pt-2">
        {shown.map((tile) => {
          const isOriginal = tile.listId === list.id && tile.id !== dragId;
          if (isOriginal) originalIndex += 1;
          return (
            <div
              data-nopan
              key={`${tile.id}-${list.id}`}
              className={cn(tile.id === dragId && 'opacity-40')}
              onDragEnd={onEndDrag}
              onContextMenu={(e) => onMenu(e, tile, list.id)}
            >
              {isOriginal && dropIndex === originalIndex && <DropLine />}
              <CardTile
                tile={tile}
                look={look}
                inList={list.id}
                lists={lists}
                people={people}
                tags={search ? tile.tags : undefined}
                highlight={search?.isTag ? search.text : undefined}
                onOpen={() => onOpen(tile.id)}
                onDragStart={onStartDrag ? (e) => onStartDrag(e, tile, list.id) : undefined}
                onDragOver={(e) => onOverTile(e, list.id, tile)}
              />
            </div>
          );
        })}
        {dropIndex !== null && dropIndex > originalIndex && <DropLine />}
      </div>
      {!search && (
        <Composer
          listId={list.id}
          quiet={quiet}
          open={composing}
          onOpenChange={(open) => onComposing(open ? list.id : null)}
          onCreated={onCreated}
        />
      )}
    </section>
  );
});

function DropLine() {
  return <div className="mb-2 h-1 rounded-full bg-ph-purple/60" />;
}

function ListHead({
  list,
  count,
  left,
  late,
  quiet,
  colour,
  onAdd,
}: {
  list: JbList;
  count: number;
  left: number;
  late: number;
  quiet: boolean;
  colour: string;
  onAdd?: () => void;
}) {
  return (
    <div className="px-1 pt-0.5">
      <div className="flex items-center gap-2">
        {!quiet && <span className="h-2.5 w-2.5 rounded-full" style={{ background: colour }} />}
        <span className={cn('text-[13px] tracking-[0.01em]', quiet ? 'font-medium text-[#1f2020]' : 'font-semibold text-[#400080]')}>{list.name}</span>
        <span
          className={cn(
            'rounded-full px-[7px] text-[11.5px] font-medium',
            quiet ? 'bg-[#e2e2e6] text-[#4a4b4d]' : 'bg-[#e6daef] text-[#3a1a4a]',
          )}
        >
          {count}
        </span>
        <span className="flex-1" />
        {onAdd && (
          <button
            type="button"
            aria-label={`Create a card in ${list.name}`}
            onClick={onAdd}
            className={cn('flex p-[3px] hover:text-ph-purple', quiet ? 'text-[#6a6b6d]' : 'text-[#7a5e8a]')}
          >
            <Plus className="h-[15px] w-[15px]" />
          </button>
        )}
      </div>
      <div className={cn('mt-0.5 text-[11.5px]', quiet ? 'text-[#5a5b5d]' : 'text-[#7a5e8a]')}>
        {left} steps left
        {late > 0 && <b className="font-semibold text-[#a32117]"> · {late} late</b>}
      </div>
    </div>
  );
}

function Composer({
  listId,
  quiet,
  open,
  onOpenChange: setOpen,
  onCreated,
}: {
  listId: string;
  quiet: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const [title, setTitle] = useState('');
  const create = useJbMutation((t: string) => createCard(listId, t));

  const submit = () => {
    const t = title.trim();
    if (!t || create.isPending) return;
    create.mutate(t, {
      onSuccess: (card) => {
        setTitle('');
        setOpen(false);
        onCreated(card.id);
      },
    });
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex items-center gap-1.5 px-1 py-1.5 text-left text-[13px] font-medium',
          quiet ? 'text-[#6a6b6d] hover:text-[#1f2020]' : 'text-ph-purple hover:underline',
        )}
      >
        <Plus className="h-3.5 w-3.5" />
        Create Card
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        autoFocus
        rows={2}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submit();
          }
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder="Enter a title for this card"
        className="resize-none rounded-[6px] border border-[#e7e6eb] bg-white px-3 py-2 text-sm text-[#1f2020] shadow-[0_1px_0_rgba(43,44,44,0.12)] outline-none focus:border-ph-purple"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={!title.trim() || create.isPending}
          className="rounded-full bg-ph-purple px-4 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
        >
          Add card
        </button>
        <button
          type="button"
          aria-label="Cancel"
          onClick={() => setOpen(false)}
          className="rounded p-1 text-[#6a6b6d] hover:text-[#1f2020]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {create.isError && <p className="text-[13px] text-[#a32117]">{errorText(create.error)}</p>}
    </div>
  );
}
