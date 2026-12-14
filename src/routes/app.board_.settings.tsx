import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { LOOK, createList, getAdminLists, reorderLists, setListArchived, updateList, type JbAdminList } from '@/api/jobBoard';
import { errorText, useAdminLists, useBoard, useJbMutation } from '@/hooks/useJobBoard';
import { BoardHeader } from '@/components/board/BoardHeader';
import { pickable } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/app/board_/settings')({
  component: BoardSettingsPage,
});

type Row = { key: string; id: string | null; name: string; personId: string | null; archived: boolean; cards: number; was: JbAdminList | null };

const toRows = (lists: JbAdminList[]): Row[] =>
  lists.map((l) => ({ key: l.id, id: l.id, name: l.name, personId: l.personId, archived: l.archived, cards: l.cards, was: l }));

const cardsWord = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`;

function BoardSettingsPage() {
  const navigate = useNavigate();
  const board = useBoard();
  const admin = board.data?.isAdmin ?? false;
  const lists = useAdminLists(admin);
  const people = pickable(board.data?.people ?? []);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (lists.data && rows === null) setRows(toRows(lists.data));
  }, [lists.data, rows]);

  const save = useJbMutation(async (draft: Row[]) => {
    const ids = new Map<string, string>();
    for (const row of draft) {
      const data = { name: row.name, personId: row.personId };
      if (!row.id) {
        ids.set(row.key, (await createList(data)).id);
        continue;
      }
      ids.set(row.key, row.id);
      if (row.was && (row.was.name !== row.name || row.was.personId !== row.personId)) await updateList(row.id, data);
      if (row.was && row.was.archived !== row.archived) await setListArchived(row.id, row.archived);
    }
    const active = draft.filter((r) => !r.archived).map((r) => ids.get(r.key)!);
    if (active.length) await reorderLists(active);
    return getAdminLists();
  });

  const active = (rows ?? []).filter((r) => !r.archived || r.was?.archived === false);
  const archived = (rows ?? []).filter((r) => r.archived && r.was?.archived !== false);

  const change = (next: Row[]) => {
    setRows(next);
    setSaved(false);
    setProblem('');
  };
  const patch = (key: string, p: Partial<Row>) => change(rows!.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const restore = (key: string) => {
    const row = rows!.find((r) => r.key === key)!;
    const rest = rows!.filter((r) => r.key !== key);
    rest.splice(active.length, 0, { ...row, archived: false });
    change(rest);
  };

  const dropOn = (key: string) => {
    if (!dragKey || dragKey === key) return setDragKey(null);
    const moving = rows!.find((r) => r.key === dragKey)!;
    const rest = rows!.filter((r) => r.key !== dragKey);
    rest.splice(
      rest.findIndex((r) => r.key === key),
      0,
      moving,
    );
    change(rest);
    setDragKey(null);
  };

  const submit = () => {
    if (!rows) return;
    if (rows.some((r) => !r.name.trim())) return setProblem('Give every list a name.');
    save.mutate(rows.map((r) => ({ ...r, name: r.name.trim() })), {
      onSuccess: (fresh) => {
        setRows(toRows(fresh));
        setSaved(true);
      },
    });
  };

  const input = 'h-10 rounded-[8px] border border-[#e7e6eb] bg-white px-3 text-sm text-[#1f2020] outline-none focus:border-ph-purple disabled:bg-[#f7f6f9] disabled:text-[#9a9a9f]';

  return (
    <div className="-m-4 min-h-[calc(100%+2rem)] bg-[#f4f3f7] text-sm text-[#454646] md:-m-6 md:min-h-[calc(100%+3rem)]">
      <BoardHeader
        look={LOOK.Colour}
        me={false}
        onMe={(me) => void navigate({ to: '/app/board', search: me ? { view: 'me' } : {} })}
        searchText=""
        onSearchText={(q) => void navigate({ to: '/app/board', search: { q } })}
        isAdmin={admin}
      />
      <div className="max-w-[820px] px-7 pb-10">
        <h1 className="mb-3.5 text-xl font-semibold text-[#1f2020]">Board settings</h1>
        {board.data && !admin && <p className="text-[#6a6b6d]">Only job board admins can change board settings.</p>}
        {lists.error && <p className="text-[#a32117]">{errorText(lists.error)}</p>}
        {rows && (
          <>
            <section className="rounded-[12px] border border-[#e7e6eb] bg-white px-[22px] py-5">
              <h2 className="text-[15px] font-semibold text-[#1f2020]">Lists</h2>
              <p className="mb-3.5 text-[13px] text-[#6a6b6d]">Give a list a person and cards in it count as with that person.</p>
              {active.map((row, i) => {
                const person = row.personId ? people.find((p) => p.id === row.personId) : undefined;
                const leaving = row.archived;
                return (
                  <div key={row.key}>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => dropOn(row.key)}
                      className={cn('flex items-center gap-2.5 py-1', dragKey === row.key && 'opacity-40')}
                    >
                      <span
                        draggable={!leaving}
                        onDragStart={() => setDragKey(row.key)}
                        onDragEnd={() => setDragKey(null)}
                        aria-label="Drag to reorder"
                        className="w-[18px] cursor-grab text-center text-base text-[#b9b8bd]"
                      >
                        ⋮⋮
                      </span>
                      <input
                        aria-label={`List ${i + 1} name`}
                        value={row.name}
                        disabled={leaving}
                        autoFocus={!row.id && row.name === ''}
                        onChange={(e) => patch(row.key, { name: e.target.value })}
                        className={cn(input, 'min-w-0 flex-1', leaving && 'line-through')}
                      />
                      <select
                        aria-label={`List ${i + 1} person`}
                        value={row.personId ?? ''}
                        disabled={leaving}
                        onChange={(e) => patch(row.key, { personId: e.target.value || null })}
                        className={cn(input, 'w-[170px]')}
                      >
                        <option value="">No person</option>
                        {row.personId && !person && (
                          <option value={row.personId}>{row.was?.personName ?? 'Former staff'}</option>
                        )}
                        {people.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => (row.id ? patch(row.key, { archived: !leaving }) : change(rows.filter((r) => r.key !== row.key)))}
                        className="w-[60px] text-left text-[13px] text-[#6a6b6d] hover:text-[#1f2020]"
                      >
                        {leaving ? 'Undo' : row.id ? 'Archive' : 'Remove'}
                      </button>
                    </div>
                    {leaving && (
                      <p className="mb-1 pl-7 text-xs text-[#a32117]">
                        {row.cards
                          ? `This list is archived when you save. Its ${cardsWord(row.cards)} will be hidden from the board until the list is restored.`
                          : 'This list is archived when you save.'}
                      </p>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => change([...active, { key: crypto.randomUUID(), id: null, name: '', personId: null, archived: false, cards: 0, was: null }, ...archived])}
                className="mt-3 pl-7 text-[13px] font-medium text-ph-purple"
              >
                + Add a list
              </button>
              {archived.length > 0 && (
                <div className="mt-5 border-t border-[#e7e6eb] pt-3.5">
                  <h3 className="mb-1.5 text-[13px] font-semibold text-[#1f2020]">Archived lists</h3>
                  {archived.map((row) => (
                    <div key={row.key} className="flex items-center gap-2.5 py-1.5 text-[13px]">
                      <span className="min-w-0 flex-1 truncate text-[#4a4b4d]">{row.name}</span>
                      <span className="text-[#6a6b6d]">{cardsWord(row.cards)}</span>
                      <button type="button" onClick={() => restore(row.key)} className="w-[60px] text-left text-[#6a6b6d] hover:text-[#1f2020]">
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <div className="mt-3.5 flex items-center justify-end gap-3">
              {problem && <span className="text-[13px] text-[#a32117]">{problem}</span>}
              {save.error && <span className="text-[13px] text-[#a32117]">{errorText(save.error)}</span>}
              {saved && <span className="text-[13px] text-[#6a6b6d]">Changes saved.</span>}
              <button
                type="button"
                disabled={save.isPending}
                onClick={submit}
                className="h-10 rounded-full bg-ph-purple px-5 font-medium text-white disabled:opacity-50"
              >
                {save.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
