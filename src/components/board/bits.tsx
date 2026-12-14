import { useState, type ReactNode } from 'react';
import { Lock, Search, X } from 'lucide-react';
import type { JbClient, JbPerson } from '@/api/jobBoard';
import { clientColour, clientLogo, initials, linkSource, personColour } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';

export function Face({ person, size = 22 }: { person: JbPerson | undefined; size?: number }) {
  return (
    <span
      title={person?.name ?? 'Former staff'}
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size > 26 ? 11 : 9,
        background: person ? personColour(person.id) : '#9a9a9f',
      }}
    >
      {person ? initials(person.name) : '?'}
    </span>
  );
}

export function Faces({ people, size = 22 }: { people: (JbPerson | undefined)[]; size?: number }) {
  return (
    <span className="flex shrink-0">
      {people.slice(0, 4).map((p, i) => (
        <span key={p?.id ?? i} className="-ml-1 rounded-full border-2 border-white first:ml-0">
          <Face person={p} size={size - 4} />
        </span>
      ))}
    </span>
  );
}

export function ClientTile({ client, size = 40, radius = 6 }: { client: JbClient | null; size?: number; radius?: number }) {
  if (client?.logoUrl) {
    return (
      <img
        src={client.logoUrl}
        alt={client.name}
        className="shrink-0 bg-white object-contain"
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center font-semibold text-white"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: clientColour(client),
        fontSize: size < 24 ? 8 : size < 36 ? 10 : 13,
      }}
    >
      {clientLogo(client)}
    </span>
  );
}

export function PrivateLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-[#f1f0f4] py-0.5 pl-1.5 pr-2 text-[11px] font-semibold normal-case tracking-normal text-[#4a4b4d]',
        className,
      )}
    >
      <Lock className="h-[11px] w-[11px]" />
      Private
    </span>
  );
}

export function Toggle({
  on,
  onChange,
  disabled,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn(
        'relative mt-px h-[22px] w-[38px] shrink-0 rounded-full transition-colors disabled:cursor-not-allowed',
        on ? 'bg-ph-purple' : 'bg-[#d3d2d8]',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] h-4 w-4 rounded-full bg-white transition-all',
          on ? 'left-[19px]' : 'left-[3px]',
        )}
      />
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  className,
  title,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  title?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#e7e6eb] bg-white px-3 text-[13px] font-medium text-[#2f3030] hover:border-ph-purple/40 hover:text-ph-purple disabled:opacity-50',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PersonSearch({
  people,
  exclude,
  onPick,
  placeholder = 'Add a person',
}: {
  people: JbPerson[];
  exclude: string[];
  onPick: (person: JbPerson) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const matches = people
    .filter((p) => !exclude.includes(p.id) && p.name.toLowerCase().includes(text.trim().toLowerCase()))
    .slice(0, 8);

  return (
    <div className="relative mt-1.5">
      <label className="flex items-center gap-2 rounded-[8px] border border-[#e7e6eb] px-2.5 py-2 text-[#8a8b8d] focus-within:border-ph-purple">
        <Search className="h-3.5 w-3.5" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm text-[#1f2020] outline-none placeholder:text-[#8a8b8d]"
        />
      </label>
      {open && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-[8px] border border-[#e7e6eb] bg-white shadow-lg">
          {matches.map((p) => (
            <button
              key={p.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onPick(p);
                setText('');
              }}
              className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-sm text-[#1f2020] hover:bg-[#f7f3fa]"
            >
              <Face person={p} />
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PersonRow({
  person,
  note,
  onRemove,
}: {
  person: JbPerson | undefined;
  note?: string;
  onRemove?: () => void;
}) {
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <Face person={person} />
      <span className="flex-1 text-[#1f2020]">
        {person?.name ?? 'Former staff'}
        {note && <small className="ml-2 text-xs text-[#6a6b6d]">{note}</small>}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${person?.name ?? 'person'}`}
          className="rounded p-0.5 text-[#8a8b8d] hover:text-[#1f2020]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function ErrorLine({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="mt-2 text-[13px] text-[#a32117]">{error}</p>;
}

export function StepText({ text, linked = true }: { text: string; linked?: boolean }) {
  return text.split(/(https?:\/\/[^\s<>()]+)/).map((part, i) =>
    i % 2 === 0 ? (
      part
    ) : linked ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noreferrer"
        title={part}
        onClick={(e) => e.stopPropagation()}
        className="font-medium text-ph-purple hover:underline"
      >
        {linkSource(part)} link
      </a>
    ) : (
      <span key={i} className="font-medium text-ph-purple">
        {linkSource(part)} link
      </span>
    ),
  );
}
