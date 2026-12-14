import { useState } from 'react';
import { Kanban } from 'lucide-react';
import { tickStep, type JbBoard, type JbDueStep, type JbLook, type JbTile } from '@/api/jobBoard';
import { errorText, useJbMutation, useMeView } from '@/hooks/useJobBoard';
import { addDays, todayIso } from '@/lib/timesheets';
import { clientColour, clientName, dayDate, peopleById, shortDate } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { CardTile } from './CardTile';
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

  if (me.isError) return <p className="px-7 text-sm text-[#a32117]">{errorText(me.error)}</p>;
  if (!me.data) return <p className="px-7 text-sm text-[#6a6b6d]">Loading…</p>;
  const data = me.data;

  const columns: { title: string; note: string; colour: string; tiles: JbTile[] }[] = [
    { title: 'In my list', note: 'Cards assigned to you', colour: '#702f8f', tiles: data.inMyList },
    { title: 'Your steps on other cards', note: 'Action required on another card', colour: '#1f5fa8', tiles: data.myStepsElsewhere },
    { title: 'Cards you follow', note: 'Cards you follow for updates', colour: '#0f7fa8', tiles: data.following },
  ];

  return (
    <div className="flex items-start gap-[18px] overflow-x-auto px-7 pb-10">
      <section className="w-[320px] flex-none rounded-[10px] border border-[#e7e6eb] bg-white p-4">
        <div className="flex items-baseline gap-2">
          <h2 className="text-lg font-semibold text-[#1f2020]">Due from me</h2>
          <span className="text-[13px] text-[#6a6b6d]">
            {data.due.length} {data.due.length === 1 ? 'step' : 'steps'}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[#6a6b6d]">All checklist steps assigned to you</p>
        {data.due.length === 0 && <p className="mt-4 text-[13px] text-[#6a6b6d]">Nothing due this week.</p>}
        {GROUPS.map((g) => {
          const steps = data.due.filter((s) => groupOf(s.dueDate, today) === g.key);
          if (steps.length === 0) return null;
          return (
            <div key={g.key} className="mt-4">
              <h3
                className={cn(
                  'mb-2 text-xs font-semibold uppercase tracking-[0.05em]',
                  g.key === 'late' ? 'text-[#a32117]' : 'text-[#4a4b4d]',
                )}
              >
                {g.label}
              </h3>
              <div className="flex flex-col gap-1.5">
                {steps.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      'flex items-center gap-2.5 rounded-[8px] border px-3 py-2',
                      g.key === 'late'
                        ? 'border-[#f3c6c0] bg-[#fbe4e1]'
                        : g.key === 'today'
                          ? 'border-[#f2d48a] bg-[#fff1cc]'
                          : 'border-[#e7e6eb] bg-white',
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
                      <span className="block text-sm text-[#1f2020] [overflow-wrap:anywhere]">
                        <StepText text={s.text} linked={false} />
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-[#6a6b6d]">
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
        <MeColumn key={c.title} board={board} look={look} onOpen={onOpen} {...c} />
      ))}
      {prompt && <StepPrompt prompt={prompt} onClose={() => setPrompt(null)} />}
    </div>
  );
}

function MeColumn({
  board,
  look,
  onOpen,
  title,
  note,
  colour,
  tiles,
}: {
  board: JbBoard;
  look: JbLook;
  onOpen: (cardId: string) => void;
  title: string;
  note: string;
  colour: string;
  tiles: JbTile[];
}) {
  const lists = new Map(board.lists.map((l) => [l.id, l]));
  const people = peopleById(board.people);
  return (
    <section className="flex w-[290px] flex-none flex-col gap-2 rounded-[10px] p-2.5" style={{ background: `${colour}17` }}>
      <div className="px-1 pb-1 pt-0.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: colour }} />
          <span className="text-sm font-semibold text-[#1f2020]">{title}</span>
          <span className="rounded-full bg-white px-[7px] text-xs font-medium text-[#4a4b4d]">{tiles.length}</span>
        </div>
        <div className="mt-0.5 text-xs text-[#5a5b5d]">{note}</div>
      </div>
      {tiles.length === 0 && <div className="px-1 pb-2 text-[13px] text-[#6a6b6d]">No cards here.</div>}
      {tiles.map((t) => (
        <div key={t.id} className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5 px-1 text-xs font-semibold text-[#3a3b3d]">
            <Kanban className="h-3 w-3 text-[#6a6b6d]" />
            {lists.get(t.listId)?.name ?? ''}
          </span>
          <CardTile tile={t} look={look} inList={t.listId} lists={lists} people={people} onOpen={() => onOpen(t.id)} />
        </div>
      ))}
    </section>
  );
}
