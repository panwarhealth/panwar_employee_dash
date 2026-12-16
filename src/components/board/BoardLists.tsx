import { useDragGhost } from './DragGhost';
import { useState, type DragEvent, type MouseEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { LOOK, createCard, moveCard, type JbBoard, type JbList, type JbLook, type JbTile } from '@/api/jobBoard';
import { errorText, jbKeys, useJbMutation } from '@/hooks/useJobBoard';
import { listColour, peopleById, tilesInList } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { CardTile } from './CardTile';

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
}: {
  board: JbBoard;
  tiles: JbTile[];
  look: JbLook;
  search: { text: string; isTag: boolean } | null;
  onOpen: (cardId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [composing, setComposing] = useState<string | null>(null);
  const ghost = useDragGhost();
  const lists = new Map(board.lists.map((l) => [l.id, l]));
  const people = peopleById(board.people);
  const move = useJbMutation(({ id, listId, index }: { id: string; listId: string; index: number }) =>
    moveCard(id, listId, index),
  );

  const originals = (listId: string) =>
    tiles.filter((t) => t.listId === listId && t.id !== dragId).sort((a, b) => a.sortOrder - b.sortOrder);

  const finishDrop = () => {
    if (dragId && drop) {
      const id = dragId;
      const target = drop;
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
      move.mutate({ id, listId: target.listId, index: target.index });
    }
    setDragId(null);
    setDrop(null);
  };

  const overTile = (e: DragEvent, list: JbList, tile: JbTile) => {
    if (!dragId || tile.listId !== list.id) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const index = originals(list.id).findIndex((t) => t.id === tile.id);
    if (index < 0) return;
    const next = { listId: list.id, index: e.clientY > rect.top + rect.height / 2 ? index + 1 : index };
    if (next.listId !== drop?.listId || next.index !== drop.index) setDrop(next);
  };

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
        const shown = tilesInList(tiles, list.id);
        if (search && shown.length === 0) return null;
        const left = shown.reduce((a, t) => a + (t.stepsTotal - t.stepsDone), 0);
        const late = shown.filter((t) => t.stepsLate > 0).length;
        const quiet = look === LOOK.Quiet;
        const colour = listColour(i);
        const dropIndex = drop?.listId === list.id ? drop.index : null;
        let originalIndex = -1;

        return (
          <section
            key={list.id}
            onDragOver={(e) => {
              if (!dragId) return;
              e.preventDefault();
              if (drop?.listId !== list.id) setDrop({ listId: list.id, index: originals(list.id).length });
            }}
            onDrop={(e) => {
              e.preventDefault();
              finishDrop();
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
              onAdd={search ? undefined : () => setComposing(list.id)}
            />
            <div className="-ml-1 -mr-2 -mt-1 flex min-h-0 flex-col gap-2 overflow-y-auto overflow-x-hidden pb-1 pl-1 pr-2 pt-1">
              {shown.map((tile) => {
                const isOriginal = tile.listId === list.id && tile.id !== dragId;
                if (isOriginal) originalIndex += 1;
                return (
                  <div
                    data-nopan
                    key={`${tile.id}-${list.id}`}
                    className={cn(tile.id === dragId && 'opacity-75')}
                    onDragEnd={() => {
                      setDragId(null);
                      setDrop(null);
                    }}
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
                      onDragStart={
                        search
                          ? undefined
                          : (e) => {
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', tile.id);
                              ghost.start(
                                e,
                                <CardTile tile={tile} look={look} inList={list.id} lists={lists} people={people} onOpen={() => {}} />,
                              );
                              setDragId(tile.id);
                            }
                      }
                      onDragOver={(e) => overTile(e, list, tile)}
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
                open={composing === list.id}
                onOpenChange={(open) => setComposing(open ? list.id : null)}
                onCreated={onOpen}
              />
            )}
          </section>
        );
      })}
      {ghost.layer}
    </div>
  );
}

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
