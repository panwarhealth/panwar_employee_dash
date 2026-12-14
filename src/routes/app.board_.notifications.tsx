import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { LOOK, NOTIFY, saveNotifySettings, type JbNotifyKind, type JbNotifySetting } from '@/api/jobBoard';
import { errorText, jbKeys, useBoard, useJbMutation, useNotifySettings } from '@/hooks/useJobBoard';
import { BoardHeader } from '@/components/board/BoardHeader';
import { Toggle } from '@/components/board/bits';

export const Route = createFileRoute('/app/board_/notifications')({
  component: NotificationSettingsPage,
});

const ROWS: { kind: JbNotifyKind; title: string; note?: string }[] = [
  { kind: NOTIFY.Tag, title: 'Someone tags you', note: 'In a comment or a checklist step' },
  { kind: NOTIFY.Step, title: 'Someone gives you a step', note: 'A checklist step is set to you' },
  { kind: NOTIFY.Move, title: 'A card moves into your list' },
  { kind: NOTIFY.Due, title: 'Due date reminders', note: 'The day before and the morning of' },
  { kind: NOTIFY.Follow, title: 'Cards you follow', note: 'All followed card updates' },
];

function NotificationSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const board = useBoard();
  const settings = useNotifySettings();
  const save = useJbMutation((next: JbNotifySetting[]) => saveNotifySettings(next));

  const change = (kind: JbNotifyKind, patch: Partial<JbNotifySetting>) => {
    const next = (settings.data ?? []).map((s) => (s.kind === kind ? { ...s, ...patch } : s));
    queryClient.setQueryData(jbKeys.notifySettings, next);
    save.mutate(next);
  };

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
        <h1 className="text-xl font-semibold text-[#1f2020]">Manage notifications</h1>
        <p className="mb-3.5 mt-1 text-[13px] text-[#6a6b6d]">Manage bell and email preferences.</p>
        {settings.error && <p className="text-[#a32117]">{errorText(settings.error)}</p>}
        {settings.data && (
          <div className="max-w-[704px] overflow-hidden rounded-[12px] border border-[#e7e6eb] bg-white">
            <div className="flex items-center border-b border-[#e7e6eb] bg-[#faf9fb] px-[18px] py-2.5 text-xs text-[#6a6b6d]">
              <span className="flex-1">When</span>
              <span className="w-[90px] text-center">Bell</span>
              <span className="w-[90px] text-center">Email</span>
            </div>
            {ROWS.map((row) => {
              const s = settings.data.find((x) => x.kind === row.kind);
              if (!s) return null;
              return (
                <div key={row.kind} className="flex items-center border-b border-[#e7e6eb] px-[18px] py-3.5">
                  <span className="flex-1">
                    <span className="block text-sm text-[#1f2020]">{row.title}</span>
                    {row.note && <span className="block text-xs text-[#6a6b6d]">{row.note}</span>}
                  </span>
                  <span className="flex w-[90px] justify-center">
                    <Toggle on={s.bell} onChange={(on) => change(row.kind, { bell: on })} label={`${row.title} in the bell`} />
                  </span>
                  <span className="flex w-[90px] justify-center">
                    <Toggle on={s.email} onChange={(on) => change(row.kind, { email: on })} label={`${row.title} by email`} />
                  </span>
                </div>
              );
            })}
            <p className="px-[18px] py-3 text-[13px] text-[#6a6b6d]">Sent once if unopened after two hours. Self-changes are not emailed.</p>
          </div>
        )}
        {save.error && <p className="mt-2 text-[13px] text-[#a32117]">{errorText(save.error)}</p>}
      </div>
    </div>
  );
}
