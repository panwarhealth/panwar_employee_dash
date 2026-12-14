import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from '@tanstack/react-router';
import { Clock } from 'lucide-react';
import { NOTIFY, readAllNotifications, readNotification, type JbBellItem } from '@/api/jobBoard';
import { errorText, useBell, useBoard, useJbMutation } from '@/hooks/useJobBoard';
import { clockTime, firstName, localDate, peopleById } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { ClientTile, Face } from './bits';

type Tab = 'mentions' | 'everything';

const dayKey = (utc: string) => new Date(utc).toDateString();

const dayHeading = (utc: string) => {
  const d = new Date(utc);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return localDate(utc);
};

const timeLabel = (utc: string) => {
  const minutes = Math.floor((Date.now() - new Date(utc).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const heading = dayHeading(utc);
  return heading === 'Today' ? clockTime(utc) : `${heading} ${clockTime(utc)}`;
};

const groupsOf = (items: JbBellItem[]) => {
  const days: { key: string; heading: string; cards: JbBellItem[][] }[] = [];
  for (const item of items) {
    let day = days.find((d) => d.key === dayKey(item.createdAt));
    if (!day) days.push((day = { key: dayKey(item.createdAt), heading: dayHeading(item.createdAt), cards: [] }));
    const group = day.cards.find((g) => g[0]!.cardId === item.cardId);
    if (group) group.push(item);
    else day.cards.push([item]);
  }
  return days;
};

export function BellDrawer({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const bell = useBell();
  const people = peopleById(useBoard().data?.people ?? []);
  const [tab, setTab] = useState<Tab>('mentions');
  const readAll = useJbMutation(() => readAllNotifications());
  const readOne = useJbMutation((id: string) => readNotification(id));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const items = (bell.data?.items ?? []).filter((n) => tab === 'everything' || n.kind === NOTIFY.Tag);
  const counts: Record<Tab, number> = { mentions: bell.data?.unreadMentions ?? 0, everything: bell.data?.unreadAll ?? 0 };

  const open = (group: JbBellItem[]) => {
    for (const n of group) if (!n.read) readOne.mutate(n.id);
    const comment = group.find((n) => n.commentId)?.commentId ?? undefined;
    onClose();
    void navigate({ to: '/app/board', search: { card: group[0]!.cardId, comment } });
  };

  return createPortal(
    <div className="fixed inset-0 z-[55] bg-[rgba(31,32,32,0.28)]" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Notifications"
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-0 right-0 top-0 flex w-[480px] max-w-full flex-col bg-white text-sm text-[#2f3030] shadow-[-8px_0_28px_rgba(31,32,32,0.18)]"
      >
        <div className="flex items-center px-[18px] pt-3.5">
          <h2 className="text-[17px] font-semibold text-[#1f2020]">Notifications</h2>
          <span className="flex-1" />
          <Link to="/app/board/notifications" onClick={onClose} className="mr-3.5 text-[13px] text-[#6a6b6d] hover:text-[#1f2020]">
            Settings
          </Link>
          <button
            type="button"
            disabled={readAll.isPending || counts.everything === 0}
            onClick={() => readAll.mutate(undefined)}
            className="text-[13px] font-medium text-ph-purple disabled:opacity-50"
          >
            Mark all as read
          </button>
        </div>
        <div className="flex gap-1 border-b border-[#e7e6eb] px-3.5 pt-1.5">
          {(['mentions', 'everything'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                '-mb-px flex items-center gap-1.5 border-b-[3px] px-2 py-2.5 font-semibold',
                tab === t ? 'border-ph-purple text-[#1f2020]' : 'border-transparent text-[#6a6b6d]',
              )}
            >
              {t === 'mentions' ? 'Mentions' : 'Everything'}
              {counts[t] > 0 && <span className="rounded-full bg-[#ff8c50] px-[7px] text-[11px] text-[#2f3030]">{counts[t]}</span>}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-2.5">
          {bell.isLoading && <p className="px-[18px] py-4 text-[#6a6b6d]">Loading…</p>}
          {bell.error && <p className="px-[18px] py-4 text-[#a32117]">{errorText(bell.error)}</p>}
          {bell.data && items.length === 0 && (
            <p className="px-[18px] py-4 text-[#6a6b6d]">{tab === 'mentions' ? 'Nobody has tagged you yet.' : 'No notifications yet.'}</p>
          )}
          {groupsOf(items).map((day) => (
            <div key={day.key}>
              <div className="px-[18px] pb-1 pt-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-[#6a6b6d]">{day.heading}</div>
              {day.cards.map((group) => {
                const first = group[0]!;
                const unread = group.some((n) => !n.read);
                return (
                  <div
                    key={first.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => open(group)}
                    onKeyDown={(e) => e.key === 'Enter' && open(group)}
                    className={cn('cursor-pointer border-t border-[#e7e6eb] px-[18px] py-3', unread ? 'bg-[#f7f2fa]' : 'bg-white hover:bg-[#faf9fb]')}
                  >
                    <div className="mb-1.5 flex items-center gap-2">
                      <ClientTile client={first.client} size={22} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#1f2020]">{first.cardLabel}</span>
                      {unread && <span aria-label="Unread" className="h-[9px] w-[9px] flex-none rounded-full bg-ph-purple" />}
                    </div>
                    {group.map((n) => {
                      const actor = n.actorId ? people.get(n.actorId) : undefined;
                      return (
                        <div key={n.id} className="flex gap-2.5 py-1 pl-[30px]">
                          {n.actorId ? (
                            <Face person={actor} />
                          ) : (
                            <span className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-[#fff1cc] text-[#7a4b00]">
                              <Clock className="h-3 w-3" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="text-[13px]">
                              {n.actorId && <b className="font-semibold">{actor ? firstName(actor.name) : 'Former staff'} </b>}
                              {n.text}
                            </span>
                            {n.quote && <span className="mt-1 block rounded-[8px] bg-[#f4f3f7] px-2.5 py-1.5 text-[13px] text-[#3a3b3d]">{n.quote}</span>}
                            <span className="mt-0.5 block text-xs text-[#8a8b8d]">{timeLabel(n.createdAt)}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
