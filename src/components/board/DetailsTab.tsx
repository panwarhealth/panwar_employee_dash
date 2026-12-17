import { Fragment, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Link2, Lock, X } from 'lucide-react';
import { addLink, addTag, editCard, linkHref, removeLink, removeTag, type JbCard } from '@/api/jobBoard';
import { errorText, useClients, useJbMutation, useTags } from '@/hooks/useJobBoard';
import { longDate } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { ClientTile, GhostButton } from './bits';

const field = 'flex h-[38px] items-center gap-2 rounded-[8px] px-[11px] text-sm font-medium text-[#1f2020] whitespace-nowrap';

export function DetailsTab({ card, onTag }: { card: JbCard; onTag: (tag: string) => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
      <section className="rounded-[12px] border border-[#e7e6eb] bg-[#f5f0fa] px-[18px] py-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-[5px] block text-xs text-[#6a6b6d]">Client</label>
            {card.job ? (
              <div className={`${field} bg-[#f4f3f7]`}>
                <ClientTile client={card.client} size={20} radius={5} />
                {card.client?.name ?? 'No client'}
              </div>
            ) : (
              <ClientSelect card={card} />
            )}
          </div>
          <div>
            <label className="mb-[5px] block text-xs text-[#6a6b6d]">
              Due date <span className="text-[#a7a6ad]">· last step</span>
            </label>
            <div className={`${field} bg-[#f4f3f7] ${card.dueDate ? '' : 'font-normal text-[#8a8b8d]'}`}>
              {card.dueDate ? longDate(card.dueDate) : 'No dated steps yet'}
            </div>
          </div>
        </div>
        {card.job && (
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#6a6b6d]">
            <Lock className="h-3 w-3" />
            Client comes from Justin job
            <Link to="/app/timesheets/jobs/$jobId" params={{ jobId: card.job.id }} className="font-medium text-ph-purple">
              {card.job.code}
            </Link>
          </div>
        )}
        <TagBox card={card} onTag={onTag} />
        <div className="my-4 h-px bg-[#e7e6eb]" />
        <Description card={card} />
      </section>
      <Links card={card} />
    </div>
  );
}

function ClientSelect({ card }: { card: JbCard }) {
  const clients = useClients();
  const save = useJbMutation((clientId: string | null) =>
    editCard(card.id, { title: card.title, description: card.description, clientId }),
  );
  return (
    <>
      <div className={`${field} border border-[#d6d5dc] bg-white`}>
        <ClientTile client={card.client} size={20} radius={5} />
        <select
          aria-label="Client"
          value={card.client?.id ?? ''}
          onChange={(e) => save.mutate(e.target.value || null)}
          className="min-w-0 flex-1 cursor-pointer bg-transparent text-sm font-medium text-[#1f2020] outline-none"
        >
          <option value="">No client</option>
          {clients.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      {save.isError && <p className="mt-1 text-[13px] text-[#a32117]">{errorText(save.error)}</p>}
    </>
  );
}

function TagBox({ card, onTag }: { card: JbCard; onTag: (tag: string) => void }) {
  const tags = useTags();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const add = useJbMutation((name: string) => addTag(card.id, name));
  const remove = useJbMutation((name: string) => removeTag(card.id, name));
  const typed = text.trim().toLowerCase();
  const have = new Set(card.tags.map((t) => t.toLowerCase()));
  const matches = typed
    ? (tags.data ?? []).filter((t) => t.name.toLowerCase().includes(typed) && !have.has(t.name.toLowerCase())).slice(0, 6)
    : [];

  const commit = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    add.mutate(clean, { onSuccess: () => setText('') });
  };

  return (
    <div className="relative mt-3.5">
      <label className="mb-[5px] block text-xs text-[#6a6b6d]">Tags</label>
      <div
        className={`flex min-h-10 flex-wrap items-center gap-1.5 rounded-[8px] bg-white ${
          focused ? 'border-2 border-ph-purple px-[7px] py-1' : 'border border-[#d6d5dc] px-2 py-[5px]'
        }`}
      >
        {card.tags.map((t) => (
          <span key={t} className="inline-flex h-[26px] items-center gap-[5px] rounded-full bg-[#f3ecf8] pl-2.5 pr-1.5 text-[13px] font-semibold text-ph-purple">
            <button type="button" title={`Show every card tagged ${t}`} onClick={() => onTag(t)}>
              {t}
            </button>
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => remove.mutate(t)} className="opacity-60 hover:opacity-100">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const exact = matches.find((m) => m.name.toLowerCase() === typed);
              commit(exact ? exact.name : text);
            }
          }}
          placeholder={card.tags.length ? '' : 'Add a tag'}
          className="min-w-[120px] flex-1 bg-transparent pl-1 text-sm text-[#1f2020] outline-none placeholder:text-[#8a8b8d]"
        />
      </div>
      {focused && typed && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-[340px] overflow-hidden rounded-[10px] border border-[#e7e6eb] bg-white shadow-[0_12px_30px_rgba(20,10,30,0.18)]">
          {matches.map((m) => (
            <button
              key={m.name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commit(m.name)}
              className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-[#f7f3fa]"
            >
              <span className="rounded-full bg-[#f3ecf8] px-2.5 py-0.5 text-[13px] font-semibold text-ph-purple">{m.name}</span>
              <small className="text-xs text-[#6a6b6d]">
                {m.cards} {m.cards === 1 ? 'card' : 'cards'}
              </small>
            </button>
          ))}
          {!matches.some((m) => m.name.toLowerCase() === typed) && (
            <div className={cn('px-3 py-[9px] text-xs text-[#6a6b6d]', matches.length > 0 && 'border-t border-[#e7e6eb]')}>
              Press Enter to create this tag.
            </div>
          )}
        </div>
      )}
      {(add.error ?? remove.error) && <p className="mt-1 text-[13px] text-[#a32117]">{errorText(add.error ?? remove.error)}</p>}
    </div>
  );
}

function Description({ card }: { card: JbCard }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(card.description);
  const save = useJbMutation((description: string) =>
    editCard(card.id, { title: card.title, description, clientId: card.client?.id ?? null }),
  );

  return (
    <>
      <div className="mb-1.5 flex items-center gap-2.5">
        <h3 className="text-[15px] font-semibold text-[#1f2020]">Job description</h3>
        <span className="flex-1" />
        {!editing && (
          <GhostButton
            onClick={() => {
              setText(card.description);
              setEditing(true);
            }}
          >
            Edit
          </GhostButton>
        )}
      </div>
      {editing ? (
        <div>
          <textarea
            autoFocus
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                setEditing(false);
              }
            }}
            className="w-full resize-y rounded-[8px] border border-[#d6d5dc] px-3 py-2 text-sm leading-relaxed text-[#2f3030] outline-none focus:border-ph-purple"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => save.mutate(text, { onSuccess: () => setEditing(false) })}
              className="rounded-full bg-ph-purple px-4 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              Save
            </button>
            <GhostButton onClick={() => setEditing(false)}>Cancel</GhostButton>
          </div>
          {save.isError && <p className="mt-1 text-[13px] text-[#a32117]">{errorText(save.error)}</p>}
        </div>
      ) : card.description ? (
        <p className="whitespace-pre-wrap leading-relaxed text-[#2f3030] [overflow-wrap:anywhere]">
          <Markdown text={card.description} />
        </p>
      ) : (
        <p className="text-[#8a8b8d]">No description yet.</p>
      )}
    </>
  );
}

function Links({ card }: { card: JbCard }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const add = useJbMutation(() => addLink(card.id, title.trim(), url.trim()));
  const remove = useJbMutation((id: string) => removeLink(card.id, id));
  const input =
    'h-9 rounded-[8px] border border-[#d6d5dc] px-3 text-sm text-[#1f2020] outline-none focus:border-ph-purple';

  return (
    <section className="rounded-[12px] border border-[#e7e6eb] bg-[#f5f0fa] px-[18px] py-4">
      <div className="mb-3 flex items-center gap-2.5">
        <h3 className="text-[15px] font-semibold text-[#1f2020]">Helpful links</h3>
        <span className="flex-1" />
        <GhostButton onClick={() => setOpen((o) => !o)}>+ Add link</GhostButton>
      </div>
      {open && (
        <form
          className="mb-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate(undefined, {
              onSuccess: () => {
                setTitle('');
                setUrl('');
                setOpen(false);
              },
            });
          }}
        >
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name" className={`${input} w-48`} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className={`${input} min-w-0 flex-1`} />
          <button
            type="submit"
            disabled={!title.trim() || !url.trim() || add.isPending}
            className="rounded-full bg-ph-purple px-4 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            Add
          </button>
        </form>
      )}
      {card.links.length === 0 && !open && <p className="text-[13px] text-[#8a8b8d]">No links yet.</p>}
      <div>
        {card.links.map((l, i) => (
          <div key={l.id} className={`group flex items-center gap-2.5 px-0.5 py-1.5 ${i > 0 ? 'border-t border-[#e7e6eb]' : ''}`}>
            <Link2 className="h-3.5 w-3.5 text-ph-purple" />
            <a href={linkHref(card.id, l)} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-ph-purple hover:underline">
              {l.title}
            </a>
            <button
              type="button"
              aria-label={`Remove ${l.title}`}
              onClick={() => remove.mutate(l.id)}
              className="invisible rounded p-0.5 text-[#8a8b8d] hover:text-[#a32117] group-hover:visible"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      {(add.error ?? remove.error) && <p className="mt-1 text-[13px] text-[#a32117]">{errorText(add.error ?? remove.error)}</p>}
    </section>
  );
}

const inline =
  /\[([^\]]*)\]\((https?:\/\/[^\s)]+)(?:\s+"[^"]*")?\)|\*\*([^*]+)\*\*|(https?:\/\/[^\s<>()]+)|(?<![\w\\])_([^_\n]+)_(?!\w)/g;
const linkClass = 'font-medium text-ph-purple hover:underline';

function unescape(text: string) {
  return text.replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, '$1');
}

function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(inline)) {
    parts.push(unescape(text.slice(last, m.index)));
    const [, label, url, bold, bare, italic] = m;
    if (url)
      parts.push(
        <a key={m.index} href={url} target="_blank" rel="noreferrer" className={linkClass}>
          {unescape(label || url)}
        </a>,
      );
    else if (bold)
      parts.push(
        <strong key={m.index} className="font-semibold">
          {unescape(bold)}
        </strong>,
      );
    else if (italic) parts.push(<em key={m.index}>{unescape(italic)}</em>);
    else
      parts.push(
        <a key={m.index} href={bare} target="_blank" rel="noreferrer" className={linkClass}>
          {bare}
        </a>,
      );
    last = m.index + m[0].length;
  }
  parts.push(unescape(text.slice(last)));
  return <>{parts}</>;
}

function Markdown({ text }: { text: string }) {
  return text.split('\n').map((line, i) => {
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    return (
      <Fragment key={i}>
        {i > 0 && '\n'}
        {heading ? (
          <strong className="font-semibold">
            <Inline text={heading[1]} />
          </strong>
        ) : (
          <Inline text={line} />
        )}
      </Fragment>
    );
  });
}
