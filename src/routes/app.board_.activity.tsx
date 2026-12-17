import { useEffect, useState } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import { ACTIVITY, type JbActivityKind, type JbLogRow, type JbPerson } from '@/api/jobBoard';
import { errorText, useActivity, useBoard } from '@/hooks/useJobBoard';
import { BoardSubPage } from '@/components/board/BoardSubPage';
import { Face } from '@/components/board/bits';
import { NO_CLIENT_COLOUR, clockTime, dayWord, firstName, peopleById, BOARD_SHELL_THEME } from '@/lib/jobBoard';
import { addDays, todayIso } from '@/lib/timesheets';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/app/board_/activity')({
  staticData: { shellTheme: BOARD_SHELL_THEME },
  component: ActivityPage,
});

const KINDS: { kind: JbActivityKind; label: string }[] = [
  { kind: ACTIVITY.Moved, label: 'Moved' },
  { kind: ACTIVITY.Ticked, label: 'Ticked' },
  { kind: ACTIVITY.Comment, label: 'Comment' },
  { kind: ACTIVITY.Created, label: 'Created' },
  { kind: ACTIVITY.Edited, label: 'Edited' },
  { kind: ACTIVITY.Archived, label: 'Archived' },
  { kind: ACTIVITY.Deleted, label: 'Deleted' },
  { kind: ACTIVITY.People, label: 'People' },
];

const WHEN = [
  { value: '0', label: 'Today' },
  { value: '6', label: 'Last 7 days' },
  { value: '29', label: 'Last 30 days' },
  { value: '89', label: 'Last 90 days' },
  { value: '', label: 'All time' },
];

const kindLabel = (kind: JbActivityKind) => KINDS.find((k) => k.kind === kind)?.label ?? '';

const whenText = (utc: string) => `${dayWord(utc)} ${clockTime(utc)}`;

function ActivityPage() {
  const board = useBoard();
  const people = board.data?.people ?? [];
  const byId = peopleById(people);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [person, setPerson] = useState('');
  const [when, setWhen] = useState('6');
  const [kind, setKind] = useState<JbActivityKind | undefined>();

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const activity = useActivity({
    person: person || undefined,
    kind,
    from: when ? addDays(todayIso(), -Number(when)) : undefined,
    q: q || undefined,
  });
  const rows = activity.data?.pages.flatMap((p) => p.rows) ?? [];
  const admin = board.data?.isAdmin ?? false;

  const select = 'h-9 rounded-[8px] border border-[#e7e6eb] bg-white px-2.5 text-[13px] text-[#1f2020] outline-none focus:border-ph-purple';

  return (
    <BoardSubPage>
      <div className="mb-3.5 flex items-baseline gap-2.5">
        <h1 className="text-xl font-semibold text-[#1f2020]">Activity log</h1>
        <span className="text-[13px] text-[#6a6b6d]">Complete activity log. Administrator access required.</span>
      </div>
      {board.data && !admin ? (
        <p className="text-[#6a6b6d]">Only job board admins can view the activity log.</p>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              aria-label="Search job code or title"
              placeholder="Search job code or title"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-[240px] rounded-full border border-[#e7e6eb] bg-white px-3.5 text-[13px] outline-none focus:border-ph-purple"
            />
            <label className="flex items-center gap-2 text-[13px] text-[#6a6b6d]">
              Person
              <select value={person} onChange={(e) => setPerson(e.target.value)} className={select}>
                <option value="">Everyone</option>
                {[...people]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[13px] text-[#6a6b6d]">
              When
              <select value={when} onChange={(e) => setWhen(e.target.value)} className={select}>
                {WHEN.map((w) => (
                  <option key={w.label} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mb-3 flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button
                key={k.kind}
                type="button"
                aria-pressed={kind === k.kind}
                onClick={() => setKind(kind === k.kind ? undefined : k.kind)}
                className={cn(
                  'rounded-full border border-ph-purple px-3 py-1 text-[13px]',
                  kind === k.kind ? 'bg-ph-purple text-white' : 'bg-white text-ph-purple hover:bg-[#f7f2fa]',
                )}
              >
                {k.label}
              </button>
            ))}
          </div>
          {activity.error && <p className="mb-3 text-[#a32117]">{errorText(activity.error)}</p>}
          <div className="overflow-hidden rounded-[12px] border border-[#e7e6eb] bg-white">
            <table className="w-full table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e7e6eb] text-xs text-[#4a4b4d]">
                  <th className="w-[130px] px-3.5 py-3 font-normal">When</th>
                  <th className="w-[130px] px-3.5 py-3 font-normal">Who</th>
                  <th className="px-3.5 py-3 font-normal">What</th>
                  <th className="w-[30%] px-3.5 py-3 font-normal">Card</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Row key={row.id} row={row} person={row.personId ? byId.get(row.personId) : undefined} />
                ))}
              </tbody>
            </table>
            {activity.data && rows.length === 0 && <p className="px-3.5 py-4 text-[#6a6b6d]">No activity matches these filters.</p>}
            {activity.isLoading && <p className="px-3.5 py-4 text-[#6a6b6d]">Loading…</p>}
            {activity.hasNextPage && (
              <div className="flex justify-center py-4">
                <button
                  type="button"
                  disabled={activity.isFetchingNextPage}
                  onClick={() => void activity.fetchNextPage()}
                  className="h-9 rounded-full border border-[#e7e6eb] bg-white px-[18px] text-[13px] font-medium text-[#1f2020] hover:bg-[#faf9fb] disabled:opacity-50"
                >
                  {activity.isFetchingNextPage ? 'Loading…' : 'Load older activity'}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </BoardSubPage>
  );
}

function Row({ row, person }: { row: JbLogRow; person: JbPerson | undefined }) {
  const name = person?.name ?? row.personName;
  return (
    <tr className="border-b border-[#e7e6eb] last:border-b-0">
      <td className="px-3.5 py-3 text-[#4a4b4d]">{whenText(row.at)}</td>
      <td className="px-3.5 py-3">
        {name ? (
          <span className="flex items-center gap-2 text-[#1f2020]">
            <Face person={person} />
            {firstName(name)}
          </span>
        ) : (
          <span className="text-[#6a6b6d]">Automatic</span>
        )}
      </td>
      <td className="px-3.5 py-3 text-[#1f2020] [overflow-wrap:anywhere]">
        <span className="mr-2 rounded-[4px] bg-[#f1f0f4] px-2 py-0.5 text-xs text-[#4a4b4d]">{kindLabel(row.kind)}</span>
        {row.text}
      </td>
      <td className="px-3.5 py-3">
        <span className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 flex-none rounded-full" style={{ background: row.clientColor || NO_CLIENT_COLOUR }} />
          {row.cardId ? (
            <Link to="/app/board" search={{ card: row.cardId }} className="truncate text-[#1f2020] underline decoration-[#c9c8ce] underline-offset-4 hover:decoration-ph-purple">
              {row.cardLabel}
            </Link>
          ) : (
            <span className="truncate text-[#6a6b6d]">{row.cardLabel}</span>
          )}
        </span>
      </td>
    </tr>
  );
}
