import { useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '@tanstack/react-router';
import { ArrowLeft, Bell, LogOut, Search, Settings } from 'lucide-react';
import { LOOK, exportBoard, type JbLook } from '@/api/jobBoard';
import { useAuth, useLogout } from '@/hooks/useAuth';
import { useBell } from '@/hooks/useJobBoard';
import { todayIso } from '@/lib/timesheets';
import { cn } from '@/lib/utils';
import { BellDrawer } from './BellDrawer';

export function BoardHeader({
  look,
  onLook,
  me,
  onMe,
  searchText,
  onSearchText,
  isAdmin,
}: {
  look: JbLook;
  onLook?: (look: JbLook) => void;
  me: boolean;
  onMe: (me: boolean) => void;
  searchText: string;
  onSearchText: (text: string) => void;
  isAdmin: boolean;
}) {
  const dark = look === LOOK.Colour;
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const pill = (label: string, on: boolean, onClick: () => void, big: boolean) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        'rounded-full font-semibold transition-colors',
        big ? 'px-[13px] py-[5px] text-[12px]' : 'px-3.5 py-[5px] text-[12px] font-medium',
        on
          ? dark
            ? 'bg-white text-ph-purple'
            : 'bg-ph-purple text-white'
          : dark
            ? 'text-white hover:bg-white/10'
            : 'text-[#4a4b4d] hover:bg-black/5',
      )}
    >
      {label}
    </button>
  );

  const group = cn('inline-flex items-center gap-0.5 rounded-full p-[3px]', dark ? 'bg-white/[0.16]' : 'bg-[#f1f0f4]');

  return (
    <div
      className={cn(
        'mb-[13px] flex flex-wrap items-center justify-between gap-3',
        dark ? 'bg-[#5a2373] px-7 py-2 text-white' : 'border-b border-[#e7e6eb] bg-white px-7 py-3.5 text-[#2f3030]',
      )}
    >
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => void router.navigate({ to: router.state.location.pathname === '/app/board' ? '/app' : '/app/board' })}
          className={cn(roundButton(dark), 'hidden w-auto gap-1.5 px-4 text-[13px] font-medium md:flex')}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        {!dark && (
          <span className="flex h-[26px] w-[26px] items-center justify-center rounded-[6px] bg-ph-purple text-[11px] font-semibold text-white">
            JB
          </span>
        )}
        <span className={group}>
          {pill('Team', !me, () => onMe(false), true)}
          {pill('Me', me, () => onMe(true), true)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-[13px]">
        {onLook && (
          <span className={group}>
            <span className={cn('px-2 text-[11px] font-medium', dark ? 'text-white/85' : 'text-[#6a6b6d]')}>Look</span>
            {pill('Colour', look === LOOK.Colour, () => onLook(LOOK.Colour), false)}
            {pill('Quiet', look === LOOK.Quiet, () => onLook(LOOK.Quiet), false)}
          </span>
        )}
        {dark ? (
          <input
            ref={input}
            type="search"
            aria-label="Search all cards"
            placeholder="Search all cards"
            value={searchText}
            onChange={(e) => onSearchText(e.target.value)}
            className={cn(
              'h-[33px] w-[230px] rounded-full border-0 bg-white/[0.16] px-4 text-[13px] text-white outline-none placeholder:text-white/60 focus:bg-white/25 [&::-webkit-search-cancel-button]:brightness-0 [&::-webkit-search-cancel-button]:invert',
              searchText && 'font-semibold',
            )}
          />
        ) : (
          <label className="flex h-[34px] w-[250px] items-center gap-2 rounded-full border border-[#e7e6eb] bg-[#f5f4f7] px-3 text-[13px] font-medium text-[#7a7b7d] focus-within:border-ph-purple">
            <Search className="h-3.5 w-3.5" />
            <input
              ref={input}
              type="search"
              aria-label="Search cards"
              placeholder="Search cards"
              value={searchText}
              onChange={(e) => onSearchText(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[13px] text-[#1f2020] outline-none placeholder:text-[#7a7b7d]"
            />
            <span className="rounded-[4px] border border-[#e7e6eb] px-[5px] text-[11px]">Ctrl K</span>
          </label>
        )}
        <NavPill to="/app/board/calendar" label="Calendar" dark={dark} />
        {isAdmin && <NavPill to="/app/board/activity" label="Activity" dark={dark} />}
        <BellButton dark={dark} />
        {isAdmin && <AdminMenu dark={dark} />}
        <SignOut dark={dark} />
      </div>
    </div>
  );
}

function NavPill({ to, label, dark }: { to: '/app/board/calendar' | '/app/board/activity'; label: string; dark: boolean }) {
  return (
    <Link
      to={to}
      className={cn(
        'flex h-[33px] items-center rounded-full border px-4 text-[13px] font-medium',
        dark ? 'border-white/60 text-white hover:bg-white/10' : 'border-[#e7e6eb] text-[#4a4b4d] hover:bg-black/5',
      )}
      activeProps={{ className: dark ? '!bg-white !text-ph-purple' : '!bg-ph-purple !border-ph-purple !text-white' }}
    >
      {label}
    </Link>
  );
}

function AdminMenu({ dark }: { dark: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<'csv' | 'json' | null>(null);
  const [failed, setFailed] = useState(false);
  const download = (format: 'csv' | 'json') => {
    setBusy(format);
    setFailed(false);
    exportBoard(format, todayIso())
      .then(() => setOpen(false))
      .catch(() => setFailed(true))
      .finally(() => setBusy(null));
  };
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Board admin"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={roundButton(dark)}
      >
        <Settings className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-60 overflow-hidden rounded-[10px] border border-[#e7e6eb] bg-white py-1 text-sm text-[#1f2020] shadow-lg">
          <Link to="/app/board/templates" onMouseDown={(e) => e.preventDefault()} className="block px-3.5 py-2 hover:bg-[#f7f3fa]">
            Templates
          </Link>
          <Link to="/app/board/settings" onMouseDown={(e) => e.preventDefault()} className="block px-3.5 py-2 hover:bg-[#f7f3fa]">
            Board settings
          </Link>
          <div className="my-1 border-t border-[#e7e6eb]" />
          {(['csv', 'json'] as const).map((format) => (
            <button
              key={format}
              type="button"
              disabled={busy !== null}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => download(format)}
              className="block w-full px-3.5 py-2 text-left hover:bg-[#f7f3fa] disabled:opacity-50"
            >
              {busy === format ? 'Downloading…' : `Export all cards (${format.toUpperCase()})`}
            </button>
          ))}
          {failed && <p className="px-3.5 pb-2 text-xs text-[#a32117]">The export failed. Please try again.</p>}
        </div>
      )}
    </div>
  );
}

const roundButton = (dark: boolean) =>
  cn(
    'relative flex h-[33px] w-[33px] items-center justify-center rounded-full border',
    dark ? 'border-white/60 text-white hover:bg-white/10' : 'border-[#e7e6eb] text-[#4a4b4d] hover:bg-black/5',
  );

function SignOut({ dark }: { dark: boolean }) {
  const { user } = useAuth();
  const logout = useLogout();
  return (
    <button
      type="button"
      title={user?.name ?? user?.email ?? undefined}
      onClick={() => logout.mutate()}
      disabled={logout.isPending}
      className={cn(roundButton(dark), 'hidden w-auto gap-1.5 px-4 text-[13px] font-medium md:flex')}
    >
      <LogOut className="h-3.5 w-3.5" />
      Sign out
    </button>
  );
}

function BellButton({ dark }: { dark: boolean }) {
  const bell = useBell();
  const [open, setOpen] = useState(false);
  const unread = bell.data?.unreadAll ?? 0;
  return (
    <>
      <button type="button" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => setOpen(true)} className={roundButton(dark)}>
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#ff8c50] px-1 text-center text-[11px] font-semibold leading-[18px] text-[#2f3030]">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && <BellDrawer onClose={() => setOpen(false)} />}
    </>
  );
}
