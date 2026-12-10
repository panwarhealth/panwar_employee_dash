import { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { LOOK, type JbLook } from '@/api/jobBoard';
import { cn } from '@/lib/utils';

export function BoardHeader({
  look,
  onLook,
  me,
  onMe,
  searchText,
  onSearchText,
}: {
  look: JbLook;
  onLook: (look: JbLook) => void;
  me: boolean;
  onMe: (me: boolean) => void;
  searchText: string;
  onSearchText: (text: string) => void;
}) {
  const dark = look === LOOK.Colour;
  const input = useRef<HTMLInputElement>(null);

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
        big ? 'px-[18px] py-[5px] text-[15px]' : 'px-3.5 py-[5px] text-[13px] font-medium',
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
        'mb-[22px] flex flex-wrap items-center justify-between gap-3',
        dark ? 'bg-ph-purple px-7 py-4 text-white' : 'border-b border-[#e7e6eb] bg-white px-7 py-3.5 text-[#2f3030]',
      )}
    >
      <div className="flex items-center gap-3.5">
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
      <div className="flex flex-wrap items-center gap-2">
        <span className={group}>
          <span className={cn('px-2 text-xs font-medium', dark ? 'text-white/85' : 'text-[#6a6b6d]')}>Look</span>
          {pill('Colour', look === LOOK.Colour, () => onLook(LOOK.Colour), false)}
          {pill('Quiet', look === LOOK.Quiet, () => onLook(LOOK.Quiet), false)}
        </span>
        {dark ? (
          <input
            ref={input}
            type="search"
            aria-label="Search all cards"
            placeholder="Search all cards"
            value={searchText}
            onChange={(e) => onSearchText(e.target.value)}
            className={cn(
              'h-[38px] w-[260px] rounded-full border-0 bg-white/[0.16] px-4 text-sm text-white outline-none placeholder:text-white/60 focus:bg-white/25',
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
      </div>
    </div>
  );
}
