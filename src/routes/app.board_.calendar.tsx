import { useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ChevronDown, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { LOOK, type JbCalendarStep, type JbPerson } from '@/api/jobBoard';
import { errorText, useBoard, useCalendar, useCalendarFeed } from '@/hooks/useJobBoard';
import { BoardHeader } from '@/components/board/BoardHeader';
import { Face } from '@/components/board/bits';
import { clientColour, peopleById, pickable } from '@/lib/jobBoard';
import { addDays, fromIso, todayIso, weekStart } from '@/lib/timesheets';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/app/board_/calendar')({
  component: CalendarPage,
});

const WEEKS = 5;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type Mode = { kind: 'me' } | { kind: 'all' } | { kind: 'pick'; ids: string[] };

const rangeLabel = (from: string, to: string) => {
  const a = fromIso(from);
  const b = fromIso(to);
  if (a.getFullYear() !== b.getFullYear()) return `${MONTHS[a.getMonth()]} ${a.getFullYear()} - ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
  return a.getMonth() === b.getMonth() ? MONTHS[a.getMonth()]! : `${MONTHS[a.getMonth()]} - ${MONTHS[b.getMonth()]}`;
};

function CalendarPage() {
  const navigate = useNavigate();
  const board = useBoard();
  const people = board.data?.people ?? [];
  const meId = board.data?.meId;
  const byId = peopleById(people);
  const [start, setStart] = useState(() => weekStart(todayIso()));
  const [mode, setMode] = useState<Mode>({ kind: 'all' });
  const [picking, setPicking] = useState(false);
  const [exporting, setExporting] = useState(false);

  const end = addDays(start, WEEKS * 7 - 1);
  const ids = mode.kind === 'me' ? (meId ? [meId] : []) : mode.kind === 'pick' ? mode.ids : [];
  const calendar = useCalendar(start, end, ids);
  const steps = mode.kind === 'pick' && ids.length === 0 ? [] : (calendar.data ?? []);
  const today = todayIso();
  const weekend = steps.some((s) => fromIso(s.dueDate).getDay() % 6 === 0);
  const days = weekend ? 7 : 5;
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: days }, (_, d) => addDays(start, w * 7 + d)));

  const open = (step: JbCalendarStep) => void navigate({ to: '/app/board', search: { card: step.cardId } });

  const modeButton = (kind: Mode['kind'], label: React.ReactNode, onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={mode.kind === kind}
      className={cn(
        'flex h-[30px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium',
        mode.kind === kind ? 'bg-[#efe6f5] text-ph-purple' : 'text-[#4a4b4d] hover:bg-black/5',
        kind === 'me' && 'pl-1',
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="-m-4 min-h-[calc(100%+2rem)] bg-[#f4f3f7] text-sm text-[#454646] md:-m-6 md:min-h-[calc(100%+3rem)]">
      <BoardHeader
        look={LOOK.Colour}
        me={false}
        onMe={(me) => void navigate({ to: '/app/board', search: me ? { view: 'me' } : {} })}
        searchText=""
        onSearchText={(q) => void navigate({ to: '/app/board', search: { q } })}
        isAdmin={board.data?.isAdmin ?? false}
      />
      <div className="px-7 pb-10">
        <div className="relative mb-4 flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold text-[#1f2020]">Calendar</h1>
          <span className="ml-2 flex gap-1">
            <button type="button" aria-label="Previous" onClick={() => setStart(addDays(start, -WEEKS * 7))} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e7e6eb] bg-white hover:bg-[#faf9fb]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Next" onClick={() => setStart(addDays(start, WEEKS * 7))} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e7e6eb] bg-white hover:bg-[#faf9fb]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </span>
          <button type="button" onClick={() => setStart(weekStart(today))} className="h-8 rounded-full border border-[#e7e6eb] bg-white px-3.5 text-[13px] hover:bg-[#faf9fb]">
            Today
          </button>
          <span className="text-[15px] text-[#4a4b4d]">{rangeLabel(start, weeks[WEEKS - 1]![days - 1]!)}</span>
          <span className="flex-1" />
          <div className="flex items-center gap-0.5 rounded-full border border-[#e7e6eb] bg-white p-[3px]">
            {modeButton(
              'me',
              <>
                <Face person={meId ? byId.get(meId) : undefined} />
                Only me
              </>,
              () => {
                setMode({ kind: 'me' });
                setPicking(false);
              },
            )}
            {modeButton('all', 'Everyone', () => {
              setMode({ kind: 'all' });
              setPicking(false);
            })}
            {modeButton(
              'pick',
              <>
                {mode.kind === 'pick' ? `${ids.length} ${ids.length === 1 ? 'person' : 'people'}` : 'Choose people'}
                <ChevronDown className="h-3 w-3" />
              </>,
              () => {
                if (mode.kind !== 'pick') setMode({ kind: 'pick', ids: mode.kind === 'me' && meId ? [meId] : pickable(people).map((p) => p.id) });
                setPicking((p) => !p);
                setExporting(false);
              },
            )}
          </div>
          {picking && mode.kind === 'pick' && (
            <PeoplePicker people={pickable(people)} ids={mode.ids} onChange={(next) => setMode({ kind: 'pick', ids: next })} onClose={() => setPicking(false)} />
          )}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setExporting((e) => !e);
                setPicking(false);
              }}
              className="flex h-9 items-center gap-1.5 rounded-full border border-[#e7e6eb] bg-white px-4 text-[13px] font-medium hover:bg-[#faf9fb]"
            >
              <Clock className="h-3.5 w-3.5" />
              Export to Outlook
            </button>
            {exporting && <OutlookPop onClose={() => setExporting(false)} />}
          </div>
        </div>
        {calendar.error && <p className="mb-3 text-[#a32117]">{errorText(calendar.error)}</p>}
        <div className="overflow-hidden rounded-[12px] border border-[#e7e6eb] bg-white">
          <div className="grid border-b border-[#e7e6eb]" style={{ gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }}>
            {DAY_NAMES.slice(0, days).map((d) => (
              <div key={d} className="border-l border-[#e7e6eb] px-2.5 py-2.5 text-xs text-[#4a4b4d] first:border-l-0">
                {d}
              </div>
            ))}
          </div>
          {weeks.map((week) => (
            <div key={week[0]} className="grid border-b border-[#e7e6eb] last:border-b-0" style={{ gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }}>
              {week.map((day) => {
                const date = fromIso(day);
                const isToday = day === today;
                return (
                  <div key={day} className={cn('flex min-h-[148px] flex-col gap-1.5 border-l border-[#e7e6eb] p-2 first:border-l-0', isToday && 'bg-[#faf6fc]')}>
                    <span className={cn('px-0.5 text-[13px]', isToday ? 'font-semibold text-ph-purple' : 'text-[#4a4b4d]')}>
                      {date.getDate() === 1 ? `1 ${MONTHS[date.getMonth()]!.slice(0, 3)}` : date.getDate()}
                    </span>
                    {steps
                      .filter((s) => s.dueDate === day)
                      .map((s) => (
                        <Chip key={s.stepId} step={s} person={s.personId ? byId.get(s.personId) : undefined} late={!s.done && s.dueDate < today} onOpen={() => open(s)} />
                      ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Chip({ step, person, late, onOpen }: { step: JbCalendarStep; person: JbPerson | undefined; late: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      title={`${step.code ? `${step.code} ` : ''}${step.text}`}
      onClick={onOpen}
      className={cn(
        'flex w-full items-center gap-1.5 rounded-[6px] border border-l-[3px] border-[#e7e6eb] px-1.5 py-1 text-left text-xs hover:border-[#d3d2d8]',
        late ? 'bg-[#fbe4e1]' : 'bg-white',
        step.done && 'opacity-55',
      )}
      style={{ borderLeftColor: clientColour(step.client) }}
    >
      {step.personId && <Face person={person} size={18} />}
      <span className={cn('min-w-0 flex-1 truncate', step.done && 'line-through', late ? 'text-[#a32117]' : 'text-[#2f3030]')}>{step.text}</span>
      {step.code && <span className="text-[11px] text-[#8a8b8d]">{step.code.slice(0, 3)}</span>}
    </button>
  );
}

function PeoplePicker({ people, ids, onChange, onClose }: { people: JbPerson[]; ids: string[]; onChange: (ids: string[]) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const shown = people.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = [
    { name: 'Staff', people: shown.filter((p) => !p.isContractor) },
    { name: 'Contractors', people: shown.filter((p) => p.isContractor) },
  ];
  return (
    <div role="dialog" aria-label="Choose people" className="absolute right-[170px] top-11 z-30 w-[300px] rounded-[12px] border border-[#e7e6eb] bg-white p-3 shadow-[0_12px_32px_rgba(31,32,32,0.18)]">
      <div className="mb-2 flex items-center gap-2">
        <input
          autoFocus
          placeholder="Search people"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && onClose()}
          className="h-[34px] min-w-0 flex-1 rounded-[8px] border border-[#e7e6eb] px-2.5 text-[13px] outline-none focus:border-ph-purple"
        />
        <button type="button" aria-label="Close" onClick={onClose} className="text-[#6a6b6d] hover:text-[#1f2020]">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[340px] overflow-y-auto">
        {groups
          .filter((g) => g.people.length > 0)
          .map((g) => (
            <div key={g.name}>
              <div className="px-1 pb-1 pt-2 text-xs uppercase tracking-[0.05em] text-[#6a6b6d]">{g.name}</div>
              {g.people.map((p) => {
                const ticked = ids.includes(p.id);
                return (
                  <label key={p.id} className="flex cursor-pointer items-center gap-2.5 rounded-[6px] px-1 py-1.5 hover:bg-[#faf9fb]">
                    <input
                      type="checkbox"
                      checked={ticked}
                      onChange={() => onChange(ticked ? ids.filter((x) => x !== p.id) : [...ids, p.id])}
                      className="h-4 w-4 accent-ph-purple"
                    />
                    <Face person={p} size={24} />
                    {p.name}
                  </label>
                );
              })}
            </div>
          ))}
        {shown.length === 0 && <p className="px-1 py-2 text-[13px] text-[#6a6b6d]">Nobody matches that search.</p>}
      </div>
    </div>
  );
}

function OutlookPop({ onClose }: { onClose: () => void }) {
  const feed = useCalendarFeed(true);
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!feed.data) return;
    void navigator.clipboard.writeText(feed.data).then(() => setCopied(true));
  };
  return (
    <div role="dialog" aria-label="Export to Outlook" className="absolute right-0 top-[46px] z-30 w-[380px] rounded-[12px] border border-[#e7e6eb] bg-white p-[18px] text-[#2f3030] shadow-[0_12px_32px_rgba(31,32,32,0.18)]">
      <div className="mb-2 flex items-center">
        <span className="text-base font-semibold">Export to Outlook</span>
        <span className="flex-1" />
        <button type="button" aria-label="Close" onClick={onClose} className="text-[#6a6b6d] hover:text-[#1f2020]">
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mb-3 text-[13px] text-[#4a4b4d]">
        Your steps appear in Outlook. In Outlook, go to Add calendar, select From internet, and paste this link. Outlook updates the calendar every few hours.
      </p>
      {feed.error && <p className="mb-2 text-[13px] text-[#a32117]">{errorText(feed.error)}</p>}
      <div className="flex gap-2">
        <input
          readOnly
          aria-label="Calendar link"
          value={feed.data ?? 'Loading…'}
          onFocus={(e) => e.target.select()}
          className="h-9 min-w-0 flex-1 rounded-[8px] border border-[#e7e6eb] bg-[#f7f6f9] px-2.5 text-xs text-[#4a4b4d]"
        />
        <button type="button" disabled={!feed.data} onClick={copy} className="h-9 rounded-full bg-ph-purple px-4 font-medium text-white disabled:opacity-50">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
