import { useDragGhost } from './DragGhost';
import { useCallback, useState, type DragEvent, type MouseEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Kanban } from 'lucide-react';
import { LOOK, moveCard, tickStep, type JbBoard, type JbDueStep, type JbLook, type JbMe, type JbTile } from '@/api/jobBoard';
import { errorText, jbKeys, useJbMutation, useMeView } from '@/hooks/useJobBoard';
import { addDays, todayIso } from '@/lib/timesheets';
import { clientColour, clientName, dayDate, listColour, peopleById, shortDate } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { CardMenu, type CardMenuTarget } from './CardMenu';
import { CardTile } from './CardTile';
import { DeleteCardDialog } from './DeleteCardDialog';
import { StepText } from './bits';
import { StepPrompt, type PendingPrompt } from './StepPrompt';

type Group = 'late' | 'today' | 'tomorrow' | 'week';

const GROUPS: { key: Group; label: string }[] = [
  { key: 'late', label: 'Late' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'week', label: 'This week' },
];

const groupOf = (due: string, today: string): Group =>
  due < today ? 'late' : due === today ? 'today' : due === addDays(today, 1) ? 'tomorrow' : 'week';

export function MeView({ board, look, onOpen }: { board: JbBoard; look: JbLook; onOpen: (cardId: string) => void }) {
  const me = useMeView();
  const [prompt, setPrompt] = useState<PendingPrompt | null>(null);
  const tick = useJbMutation(({ step }: { step: JbDueStep }) => tickStep(step.id, true));
  const today = todayIso();
  const [menu, setMenu] = useState<CardMenuTarget | null>(null);
  const [deleting, setDeleting] = useState<JbTile | null>(null);
  const openMenu = useCallback((e: MouseEvent, tile: JbTile) => {
    e.preventDefault();
    setMenu({ tile, listId: tile.listId, x: e.clientX, y: e.clientY });
  }, []);
  const closeMenu = useCallback(() => setMenu(null), []);

  if (me.isError) return <p className="px-7 text-sm text-[#a32117]">{errorText(me.error)}</p>;
  if (!me.data) return <p className="px-7 text-sm text-[#6a6b6d]">Loading…</p>;
  const data = me.data;

  const quiet = look === LOOK.Quiet;
  const columns: { title: string; note: string; colour: string; tiles: JbTile[]; sortable?: boolean }[] = [
    { title: 'In my list', note: 'Cards assigned to you', colour: listColour(1), tiles: data.inMyList, sortable: true },
    { title: 'Your steps on other cards', note: 'Action required on another card', colour: listColour(2), tiles: data.myStepsElsewhere },
    { title: 'Cards you follow', note: 'Cards you follow for updates', colour: listColour(3), tiles: data.following },
  ];

  return (
    <div className="flex w-max items-start gap-3 px-7 pb-8">
      <section className={listClass(quiet, 'w-[320px]')} style={listStyle(quiet)}>
        <ListTitle
          quiet={quiet}
          colour={listColour(0)}
          title="Due from me"
          count={data.due.length}
          note="Your checklist steps that are late or due this week"
        />
        {data.due.length === 0 && <p className={cn('px-1 pb-2 text-[13px]', noteClass(quiet))}>Nothing due this week.</p>}
        {GROUPS.map((g) => {
          const steps = data.due.filter((s) => groupOf(s.dueDate, today) === g.key);
          if (steps.length === 0) return null;
          return (
            <div key={g.key} className="mt-1">
              <h3
                className={cn(
                  'mb-1.5 px-1 text-[11.5px] font-semibold uppercase tracking-[0.05em]',
                  g.key === 'late' ? 'text-[#a32117]' : quiet ? 'text-[#4a4b4d]' : 'text-[#5a2373]',
                )}
              >
                {g.label}
              </h3>
              <div className="flex flex-col gap-1.5">
                {steps.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      'flex items-center gap-2.5 rounded-[6px] px-[10px] py-2 shadow-[0_1px_0_rgba(43,44,44,0.12)]',
                      g.key === 'late' ? 'bg-[#fbe4e1]' : g.key === 'today' ? 'bg-[#fff1cc]' : 'bg-white',
                    )}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Tick ${s.text}`}
                      disabled={tick.isPending}
                      onChange={() =>
                        tick.mutate(
                          { step: s },
                          {
                            onSuccess: (r) => {
                              if (r.shift || r.move) setPrompt({ cardId: s.cardId, result: r, ticked: true });
                            },
                          },
                        )
                      }
                      className="h-5 w-5 shrink-0 cursor-pointer accent-ph-purple"
                    />
                    <button type="button" onClick={() => onOpen(s.cardId)} className="min-w-0 flex-1 text-left">
                      <span className="block text-[12.5px] font-medium leading-[1.45] tracking-[0.01em] text-[#2a1735] [overflow-wrap:anywhere]">
                        <StepText text={s.text} linked={false} />
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-[#7a5e8a]">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: clientColour(s.client) }} />
                        {[s.code, s.client ? clientName(s.client) : s.cardTitle].filter(Boolean).join(' · ')}
                      </span>
                    </button>
                    <span
                      className={cn(
                        'shrink-0 text-xs',
                        g.key === 'late' ? 'text-[#a32117]' : 'text-[#4a4b4d]',
                      )}
                    >
                      {g.key === 'late'
                        ? `Late ${shortDate(s.dueDate)}`
                        : g.key === 'today'
                          ? 'Today'
                          : g.key === 'tomorrow'
                            ? 'Tomorrow'
                            : dayDate(s.dueDate)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {tick.isError && <p className="mt-2 text-[13px] text-[#a32117]">{errorText(tick.error)}</p>}
      </section>
      {columns.map((c) => (
        <MeColumn key={c.title} board={board} look={look} onOpen={onOpen} onMenu={openMenu} {...c} />
      ))}
      {menu && (
        <CardMenu target={menu} board={board} tiles={board.cards} onClose={closeMenu} onOpen={onOpen} onDelete={setDeleting} />
      )}
      {deleting && <DeleteCardDialog tile={deleting} onClose={() => setDeleting(null)} />}
      {prompt && <StepPrompt prompt={prompt} onClose={() => setPrompt(null)} />}
    </div>
  );
}

function MeColumn({
  board,
  look,
  onOpen,
  onMenu,
  title,
  note,
  colour,
  tiles,
  sortable,
}: {
  board: JbBoard;
  look: JbLook;
  onOpen: (cardId: string) => void;
  onMenu: (e: MouseEvent, tile: JbTile) => void;
  title: string;
  note: string;
  colour: string;
  tiles: JbTile[];
  sortable?: boolean;
}) {
  const queryClient = useQueryClient();
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ listId: string; index: number } | null>(null);
  const ghost = useDragGhost();
  const move = useJbMutation(({ id, listId, index }: { id: string; listId: string; index: number }) =>
    moveCard(id, listId, index),
  );
  const lists = new Map(board.lists.map((l) => [l.id, l]));
  const people = peopleById(board.people);
  const quiet = look === LOOK.Quiet;
  const canDrag = (t: JbTile) => !!sortable && lists.get(t.listId)?.personId === board.meId;
  const siblings = (listId: string) => tiles.filter((t) => t.listId === listId && canDrag(t) && t.id !== dragId);

  const groups: { listId: string; tiles: JbTile[] }[] = [];
  for (const t of tiles) {
    const last = groups[groups.length - 1];
    if (last && last.listId === t.listId) last.tiles.push(t);
    else groups.push({ listId: t.listId, tiles: [t] });
  }

  const over = (e: DragEvent, tile: JbTile) => {
    const dragged = tiles.find((t) => t.id === dragId);
    if (!dragged || dragged.listId !== tile.listId || !canDrag(tile)) return;
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const index = siblings(tile.listId).findIndex((t) => t.id === tile.id);
    if (index < 0) return;
    const next = { listId: tile.listId, index: e.clientY > rect.top + rect.height / 2 ? index + 1 : index };
    if (next.listId !== drop?.listId || next.index !== drop.index) setDrop(next);
  };

  const finish = () => {
    if (dragId && drop) {
      const id = dragId;
      const target = drop;
      queryClient.setQueryData<JbMe>(jbKeys.me, (old) => {
        if (!old) return old;
        const moving = old.inMyList.find((t) => t.id === id);
        if (!moving) return old;
        const rest = old.inMyList.filter((t) => t.id !== id);
        const peers = rest.filter((t) => t.listId === target.listId && lists.get(t.listId)?.personId === board.meId);
        const at = target.index < peers.length ? rest.indexOf(peers[target.index]) : rest.indexOf(peers[peers.length - 1]) + 1;
        rest.splice(at, 0, moving);
        return { ...old, inMyList: rest };
      });
      move.mutate({ id, listId: target.listId, index: target.index });
    }
    setDragId(null);
    setDrop(null);
  };

  return (
    <section
      className={listClass(quiet, 'w-[280px]')}
      style={listStyle(quiet)}
      onDragOver={(e) => dragId && e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <ListTitle quiet={quiet} colour={colour} title={title} count={tiles.length} note={note} />
      {tiles.length === 0 && <div className={cn('px-1 pb-2 text-[13px]', noteClass(quiet))}>No cards here.</div>}
      {groups.map((g, gi) => {
        let index = -1;
        const dropHere = drop?.listId === g.listId ? drop.index : null;
        return (
          <div key={`${g.listId}-${gi}`} className="flex flex-col gap-2">
            <span className={cn('-mb-1 flex items-center gap-1.5 px-1 text-[11.5px] font-semibold', noteClass(quiet))}>
              <Kanban className="h-3 w-3" />
              {lists.get(g.listId)?.name ?? ''}
            </span>
            {g.tiles.map((t) => {
              const counted = canDrag(t) && t.id !== dragId;
              if (counted) index += 1;
              return (
                <div
                  key={t.id}
                  className={cn(t.id === dragId && 'opacity-40')}
                  onContextMenu={(e) => onMenu(e, t)}
                  onDragEnd={() => {
                    setDragId(null);
                    setDrop(null);
                  }}
                >
                  {counted && dropHere === index && <DropLine />}
                  <CardTile
                    tile={t}
                    look={look}
                    inList={t.listId}
                    lists={lists}
                    people={people}
                    onOpen={() => onOpen(t.id)}
                    onDragStart={
                      canDrag(t)
                        ? (e) => {
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', t.id);
                            ghost.start(
                              e,
                              <CardTile tile={t} look={look} inList={t.listId} lists={lists} people={people} onOpen={() => {}} />,
                            );
                            setDragId(t.id);
                          }
                        : undefined
                    }
                    onDragOver={(e) => over(e, t)}
                  />
                </div>
              );
            })}
            {dropHere !== null && dropHere > index && <DropLine />}
          </div>
        );
      })}
      {ghost.layer}
    </section>
  );
}

function DropLine() {
  return <div className="mb-2 h-1 rounded-full bg-ph-purple/60" />;
}

const listClass = (quiet: boolean, width: string) =>
  cn('box-border flex flex-none flex-col gap-2', width, quiet ? 'rounded-[8px] bg-[#efeff1] p-2' : 'rounded-[10px] p-2.5');

const listStyle = (quiet: boolean) => (quiet ? undefined : { background: '#e2d7ea' });

const noteClass = (quiet: boolean) => (quiet ? 'text-[#5a5b5d]' : 'text-[#7a5e8a]');

function ListTitle({
  quiet,
  colour,
  title,
  count,
  note,
}: {
  quiet: boolean;
  colour: string;
  title: string;
  count: number;
  note: string;
}) {
  return (
    <div className="px-1 pt-0.5">
      <div className="flex items-center gap-2">
        {!quiet && <span className="h-2.5 w-2.5 rounded-full" style={{ background: colour }} />}
        <span
          className={cn(
            'text-[13px] tracking-[0.01em]',
            quiet ? 'font-medium text-[#1f2020]' : 'font-semibold text-[#400080]',
          )}
        >
          {title}
        </span>
        <span
          className={cn(
            'rounded-full px-[7px] text-[11.5px] font-medium',
            quiet ? 'bg-[#e2e2e6] text-[#4a4b4d]' : 'bg-[#e6daef] text-[#3a1a4a]',
          )}
        >
          {count}
        </span>
      </div>
      <div className={cn('mt-0.5 text-[11.5px]', noteClass(quiet))}>{note}</div>
    </div>
  );
}
