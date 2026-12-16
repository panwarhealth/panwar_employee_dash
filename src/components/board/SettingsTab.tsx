import { useEffect, useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import {
  FOLLOW_REASON,
  addAccess,
  addFollower,
  addMirror,
  linkJob,
  removeAccess,
  removeFollower,
  removeMirror,
  setPrivate,
  setShowOnSchedule,
  type JbCard,
  type JbFollowReason,
} from '@/api/jobBoard';
import { errorText, useBoard, useJbMutation, useJobSearch } from '@/hooks/useJobBoard';
import { peopleById, pickable } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { ClientTile, ErrorLine, GhostButton, PersonRow, PersonSearch, Toggle } from './bits';

const REASON: Record<JbFollowReason, string> = {
  [FOLLOW_REASON.InTheirList]: 'In their list',
  [FOLLOW_REASON.OnTheChecklist]: 'On the checklist',
  [FOLLOW_REASON.AddedByAdmin]: 'Added by an admin',
};

function Row({ title, note, control, off }: { title: string; note: string; control?: ReactNode; off?: boolean }) {
  return (
    <div className={cn('flex items-start gap-3', off && 'opacity-45')}>
      <span className="flex-1">
        <b className="text-sm font-semibold text-[#1f2020]">{title}</b>
        <small className="mt-0.5 block max-w-[640px] text-xs text-[#6a6b6d]">{note}</small>
      </span>
      {control}
    </div>
  );
}

const Rule = () => <div className="my-4 h-px bg-[#e7e6eb]" />;

export function SettingsTab({ card, onArchive }: { card: JbCard; onArchive: () => void }) {
  const board = useBoard().data;
  const people = pickable(board?.people ?? []);
  const byId = peopleById(board?.people ?? []);
  const isAdmin = !!board?.isAdmin;

  const schedule = useJbMutation((on: boolean) => setShowOnSchedule(card.id, on));
  const priv = useJbMutation((on: boolean) => setPrivate(card.id, on));
  const access = useJbMutation(({ id, on }: { id: string; on: boolean }) =>
    on ? addAccess(card.id, id) : removeAccess(card.id, id),
  );
  const follow = useJbMutation(({ id, on }: { id: string; on: boolean }) =>
    on ? addFollower(card.id, id) : removeFollower(card.id, id),
  );
  const mirror = useJbMutation(({ id, on }: { id: string; on: boolean }) =>
    on ? addMirror(card.id, id) : removeMirror(card.id, id),
  );
  const error = schedule.error ?? priv.error ?? access.error ?? follow.error ?? mirror.error;
  const mirrorOptions = (board?.lists ?? []).filter((l) => l.id !== card.listId && !card.mirrorListIds.includes(l.id));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <section className="rounded-[12px] border border-[#e7e6eb] bg-[#f5f0fa] px-6 py-[22px]">
        <h3 className="mb-2 text-[15px] font-semibold text-[#1f2020]">Justin job</h3>
        <JobPicker card={card} />
        <Rule />
        <Row
          title="Sync checklist with Justin's scheduler"
          note={card.job ? 'Steps, people and due dates stay the same in both.' : 'Link a Justin job first.'}
          off={!card.job}
          control={
            <Toggle
              label="Sync checklist with Justin's scheduler"
              on={!!card.job && card.showOnSchedule}
              disabled={!card.job || schedule.isPending}
              onChange={(on) => schedule.mutate(on)}
            />
          }
        />
        <Rule />
        <Row
          title="Private"
          note={
            card.isPrivate
              ? 'Only these people can see this card. Admins see every card.'
              : 'Only chosen people can see this card. Admins see every card.'
          }
          control={<Toggle label="Private" on={card.isPrivate} disabled={priv.isPending} onChange={(on) => priv.mutate(on)} />}
        />
        {card.isPrivate && (
          <div className="mt-3">
            {card.accessIds.map((id) => (
              <PersonRow key={id} person={byId.get(id)} onRemove={() => access.mutate({ id, on: false })} />
            ))}
            <PersonSearch people={people} exclude={card.accessIds} onPick={(p) => access.mutate({ id: p.id, on: true })} />
          </div>
        )}
        <Rule />
        <Row title="Mirrors" note="Show this card in other lists too. A mirror opens this card. The original stays in its own list." />
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {card.mirrorListIds.map((id) => {
            const list = board?.lists.find((l) => l.id === id);
            return (
              <span key={id} className="inline-flex h-[26px] items-center gap-[5px] rounded-full bg-[#f3ecf8] pl-2.5 pr-1.5 text-[13px] font-semibold text-ph-purple">
                {list?.name ?? 'Archived list'}
                <button type="button" aria-label={`Remove the mirror in ${list?.name ?? 'list'}`} onClick={() => mirror.mutate({ id, on: false })} className="opacity-60 hover:opacity-100">
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
          {mirrorOptions.length > 0 && (
            <select
              aria-label="Add a mirror"
              value=""
              onChange={(e) => e.target.value && mirror.mutate({ id: e.target.value, on: true })}
              className="h-[30px] cursor-pointer rounded-full border border-[#e7e6eb] bg-white px-3 text-[13px] text-[#2f3030] outline-none"
            >
              <option value="">Add a mirror to a list</option>
              {mirrorOptions.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <Rule />
        <Row
          title={`Followers (${card.followers.length})`}
          note="People follow automatically while they're on the checklist or the card is in their list, and stop once neither is true. Only admins can add or remove followers."
        />
        <div className="mt-3">
          {card.followers.map((f) => (
            <PersonRow
              key={f.personId}
              person={byId.get(f.personId)}
              note={REASON[f.reason]}
              onRemove={isAdmin ? () => follow.mutate({ id: f.personId, on: false }) : undefined}
            />
          ))}
          {isAdmin && (
            <PersonSearch
              people={people}
              exclude={card.followers.map((f) => f.personId)}
              onPick={(p) => follow.mutate({ id: p.id, on: true })}
            />
          )}
        </div>
        <Rule />
        <Row
          title={card.archived ? 'This card is archived' : 'Archive'}
          note={
            card.archived
              ? 'Restore it to put it back on the board.'
              : 'Archiving takes the card off the board. Search finds archived cards so you can restore them.'
          }
          control={<GhostButton onClick={onArchive}>{card.archived ? 'Restore card' : 'Archive card'}</GhostButton>}
        />
        {error && <p className="mt-3 text-[13px] text-[#a32117]">{errorText(error)}</p>}
      </section>
    </div>
  );
}

function JobPicker({ card }: { card: JbCard }) {
  const [changing, setChanging] = useState(!card.job);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const jobs = useJobSearch(query);
  const link = useJbMutation((jobId: string | null) => linkJob(card.id, jobId));

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  if (card.job && !changing) {
    return (
      <div className="flex items-center gap-2.5 rounded-[8px] border border-[#e7e6eb] px-2.5 py-2">
        <ClientTile client={card.client} size={26} radius={6} />
        <span className="min-w-0 flex-1">
          <b className="font-semibold text-[#1f2020]">{card.job.code}</b> {card.job.title}
          <small className="block text-xs text-[#6a6b6d]">{card.client?.name ?? 'No client'}</small>
        </span>
        <button type="button" onClick={() => setChanging(true)} className="text-[13px] font-medium text-ph-purple">
          Change
        </button>
      </div>
    );
  }

  return (
    <div>
      <label className="flex items-center gap-2.5 rounded-[8px] border-2 border-ph-purple px-[9px] py-[7px]">
        <Search className="h-[15px] w-[15px] text-[#8a8b8d]" />
        <input
          autoFocus={!!card.job}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search Justin jobs by code or title"
          className="min-w-0 flex-1 bg-transparent text-sm text-[#1f2020] outline-none placeholder:text-[#8a8b8d]"
        />
        {card.job && (
          <button type="button" onClick={() => setChanging(false)} className="text-[13px] font-medium text-[#6a6b6d]">
            Cancel
          </button>
        )}
      </label>
      {query && jobs.data && (
        <div className="mt-1.5 overflow-hidden rounded-[8px] border border-[#e7e6eb]">
          {jobs.data.length === 0 && <p className="px-2.5 py-2 text-[13px] text-[#6a6b6d]">No Justin jobs match that.</p>}
          {jobs.data.map((j, i) => (
            <button
              key={j.id}
              type="button"
              disabled={link.isPending || j.id === card.job?.id}
              onClick={() =>
                link.mutate(j.id, {
                  onSuccess: () => {
                    setChanging(false);
                    setText('');
                  },
                })
              }
              className={cn(
                'flex w-full items-center gap-2.5 px-2.5 py-2 text-left hover:bg-[#f7f3fa] disabled:opacity-60',
                i > 0 && 'border-t border-[#e7e6eb]',
              )}
            >
              <ClientTile client={j.client} size={26} radius={6} />
              <span className="min-w-0 flex-1">
                <b className="font-semibold text-[#1f2020]">{j.code}</b> {j.title}
                <small className="block text-xs text-[#6a6b6d]">
                  {j.client.name}
                  {j.linked && ' · Already on a card'}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
      {card.job && (
        <button
          type="button"
          onClick={() => link.mutate(null, { onSuccess: () => setChanging(false) })}
          className="mt-2 text-[13px] font-medium text-[#a32117]"
        >
          Unlink this job
        </button>
      )}
      <ErrorLine error={link.isError ? errorText(link.error) : null} />
    </div>
  );
}
