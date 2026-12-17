import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Folder, Paperclip, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getFolder, type JbCommentWrite, type JbLink, type JbPerson } from '@/api/jobBoard';
import { errorText, useBoard } from '@/hooks/useJobBoard';
import { firstName } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { Face, GhostButton } from './bits';
import { FileBadge } from './FileBadge';

interface Draft {
  body: string;
  mentionIds: string[];
  attachments: { title: string; url: string }[];
}

export function CommentBox({
  cardId,
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
  focusKey,
}: {
  cardId: string;
  initial?: { body: string; mentionIds: string[]; attachments: JbLink[] };
  submitLabel: string;
  pending: boolean;
  onSubmit: (data: JbCommentWrite, reset: () => void) => void;
  onCancel?: () => void;
  focusKey?: { text: string; personId: string; n: number } | null;
}) {
  const people = useBoard().data?.people ?? [];
  const blank: Draft = { body: '', mentionIds: [], attachments: [] };
  const [draft, setDraft] = useState<Draft>(
    initial
      ? {
          body: initial.body,
          mentionIds: initial.mentionIds,
          attachments: initial.attachments.map((a) => ({ title: a.title, url: a.url })),
        }
      : blank,
  );
  const [query, setQuery] = useState<string | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [focused, setFocused] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const blurTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(blurTimer.current), []);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight + el.offsetHeight - el.clientHeight, 220)}px`;
  }, [draft.body, focused, browsing]);

  useEffect(() => {
    if (!focusKey) return;
    setDraft((d) => ({
      ...d,
      body: `${focusKey.text} ${d.body}`.trimEnd() + ' ',
      mentionIds: d.mentionIds.includes(focusKey.personId) ? d.mentionIds : [...d.mentionIds, focusKey.personId],
    }));
    area.current?.focus();
  }, [focusKey]);

  const matches =
    query === null
      ? []
      : people.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6);

  const onType = (value: string, caret: number) => {
    setDraft((d) => ({ ...d, body: value }));
    const before = value.slice(0, caret);
    const m = /(^|\s)@([\w'-]*)$/.exec(before);
    setQuery(m ? m[2] : null);
  };

  const pick = (person: JbPerson) => {
    const el = area.current;
    const caret = el?.selectionStart ?? draft.body.length;
    const before = draft.body.slice(0, caret).replace(/@([\w'-]*)$/, `@${firstName(person.name)} `);
    const body = before + draft.body.slice(caret);
    setDraft((d) => ({
      ...d,
      body,
      mentionIds: d.mentionIds.includes(person.id) ? d.mentionIds : [...d.mentionIds, person.id],
    }));
    setQuery(null);
    setTimeout(() => {
      el?.focus();
      el?.setSelectionRange(before.length, before.length);
    }, 0);
  };

  const submit = () => {
    const body = draft.body.trim();
    if ((!body && draft.attachments.length === 0) || pending) return;
    const mentionIds = draft.mentionIds.filter((id) => {
      const p = people.find((x) => x.id === id);
      return p && body.includes(`@${firstName(p.name)}`);
    });
    onSubmit({ body, mentionIds, attachments: draft.attachments }, () => {
      setDraft(blank);
      setBrowsing(false);
    });
  };

  const open = !!initial || focused || browsing || draft.body !== '' || draft.attachments.length > 0;

  return (
    <div
      className="relative flex-none rounded-[10px] border border-[#e7e6eb] bg-white"
      onFocus={() => {
        window.clearTimeout(blurTimer.current);
        setFocused(true);
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        window.clearTimeout(blurTimer.current);
        blurTimer.current = window.setTimeout(() => setFocused(false), 200);
      }}
    >
      <div className="relative">
      <textarea
        ref={area}
        rows={initial ? 3 : open ? 2 : 1}
        value={draft.body}
        onChange={(e) => onType(e.target.value, e.target.selectionStart)}
        onKeyDown={(e) => {
          if (query !== null && matches.length > 0 && (e.key === 'Enter' || e.key === 'Tab')) {
            e.preventDefault();
            pick(matches[0]);
          } else if (e.key === 'Escape' && query !== null) {
            e.stopPropagation();
            setQuery(null);
          } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            submit();
          }
        }}
        placeholder="Add a comment. Use @ to tag."
        className={cn(
          'block w-full resize-none px-3.5 text-sm text-[#1f2020] outline-none placeholder:text-[#8a8b8d]',
          open ? 'rounded-t-[10px] border-b border-[#e7e6eb] py-2.5' : 'rounded-[10px] py-2',
        )}
      />
      {matches.length > 0 && (
        <div className="absolute left-3 top-full z-20 mt-1 w-64 overflow-hidden rounded-[8px] border border-[#e7e6eb] bg-white shadow-lg">
          {matches.map((p) => (
            <button
              key={p.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(p)}
              className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-sm text-[#1f2020] hover:bg-[#f7f3fa]"
            >
              <Face person={p} />
              {p.name}
            </button>
          ))}
        </div>
      )}
      </div>
      {draft.attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[#e7e6eb] px-3 py-2">
          {draft.attachments.map((a) => (
            <span
              key={a.url}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e7e6eb] py-1 pl-1 pr-1.5 text-xs font-semibold text-[#1f2020]"
            >
              <FileBadge name={a.title} />
              {a.title}
              <button
                type="button"
                aria-label={`Remove ${a.title}`}
                onClick={() => setDraft((d) => ({ ...d, attachments: d.attachments.filter((x) => x.url !== a.url) }))}
                className="text-[#8a8b8d] hover:text-[#1f2020]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {open && (
      <div className="flex items-center justify-between px-2.5 py-1.5" onMouseDown={(e) => e.preventDefault()}>
        <GhostButton className="h-7" onClick={() => setBrowsing((b) => !b)}>
          <Paperclip className="h-[13px] w-[13px]" />
          Attach from SharePoint
        </GhostButton>
        <div className="flex items-center gap-2">
          {onCancel && <GhostButton onClick={onCancel}>Cancel</GhostButton>}
          <button
            type="button"
            onClick={submit}
            disabled={pending || (!draft.body.trim() && draft.attachments.length === 0)}
            className="rounded-full bg-ph-purple px-4 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </div>
      )}
      {browsing && (
        <FolderPicker
          cardId={cardId}
          onPick={(file) => {
            setDraft((d) =>
              d.attachments.some((a) => a.url === file.url)
                ? d
                : { ...d, attachments: [...d.attachments, { title: file.name, url: file.url }] },
            );
            setBrowsing(false);
          }}
          onClose={() => setBrowsing(false)}
        />
      )}
    </div>
  );
}

function FolderPicker({
  cardId,
  onPick,
  onClose,
}: {
  cardId: string;
  onPick: (file: { name: string; url: string }) => void;
  onClose: () => void;
}) {
  const [path, setPath] = useState<string[]>([]);
  const joined = path.join('/');
  const folder = useQuery({
    queryKey: ['jb', 'folder', cardId, joined],
    queryFn: () => getFolder(cardId, joined || undefined),
    retry: false,
  });

  return (
    <div className="absolute left-0 top-full z-30 mt-2 w-[420px] overflow-hidden rounded-[12px] border border-[#e7e6eb] bg-white shadow-[0_14px_40px_rgba(20,10,30,0.22)]">
      <div className="flex items-center gap-2 border-b border-[#e7e6eb] px-3 py-2.5">
        {path.length > 0 && (
          <button type="button" aria-label="Back" onClick={() => setPath((p) => p.slice(0, -1))} className="text-[#6a6b6d] hover:text-[#1f2020]">
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        <span className="flex-1 truncate text-[13px] font-semibold text-[#1f2020]">
          {path.length > 0 ? path[path.length - 1] : 'Job folder'}
        </span>
        <button type="button" aria-label="Close" onClick={onClose} className="text-[#6a6b6d] hover:text-[#1f2020]">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[300px] overflow-y-auto">
        {folder.isLoading && <p className="px-3 py-3 text-[13px] text-[#6a6b6d]">Loading the folder…</p>}
        {folder.isError && <p className="px-3 py-3 text-[13px] text-[#a32117]">{errorText(folder.error)}</p>}
        {folder.data && folder.data.items.length === 0 && (
          <p className="px-3 py-3 text-[13px] text-[#6a6b6d]">This folder is empty.</p>
        )}
        {folder.data?.items.map((item) => (
          <button
            key={item.url}
            type="button"
            onClick={() => (item.isFolder ? setPath((p) => [...p, item.name]) : onPick(item))}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-[#1f2020] hover:bg-[#f7f3fa]"
          >
            {item.isFolder ? <Folder className="h-4 w-4 text-[#8a8b8d]" /> : <FileBadge name={item.name} />}
            <span className="flex-1 truncate">{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
