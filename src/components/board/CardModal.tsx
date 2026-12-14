import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Folder, Link2, X } from 'lucide-react';
import { ApiError } from '@/api/client';
import { archiveCard, editCard, getFolder, markSeen, moveCard, type JbCard } from '@/api/jobBoard';
import { errorText, useBoard, useCard, useFeed, useJbMutation } from '@/hooks/useJobBoard';
import { cardUrl, clientColour, clientName, localDate } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { ClientTile, GhostButton, PrivateLabel } from './bits';
import { CommentsTab } from './CommentsTab';
import { ChecklistTab } from './ChecklistTab';
import { DetailsTab } from './DetailsTab';
import { FinancialsTab } from './FinancialsTab';
import { SettingsTab } from './SettingsTab';

type Tab = 'comments' | 'checklist' | 'details' | 'financials' | 'settings';

export function CardModal({
  cardId,
  commentId,
  onClose,
  onTag,
}: {
  cardId: string;
  commentId?: string;
  onClose: () => void;
  onTag: (tag: string) => void;
}) {
  const card = useCard(cardId);
  const [seenAt, setSeenAt] = useState<string | null | undefined>(undefined);
  const marked = useRef(false);

  useEffect(() => {
    if (!card.data || marked.current) return;
    marked.current = true;
    setSeenAt(card.data.seenAt);
    void markSeen(cardId).catch(() => undefined);
  }, [card.data, cardId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[data-jb-prompt]')) onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const status = card.error instanceof ApiError ? card.error.status : null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(31,24,38,0.42)] px-4 pt-10"
      onMouseDown={onClose}
    >
      {card.data && seenAt !== undefined ? (
        <CardBody card={card.data} seenAt={seenAt} commentId={commentId} onClose={onClose} onTag={onTag} />
      ) : (
        <div
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => e.stopPropagation()}
          className="w-[480px] max-w-full rounded-[14px] bg-white p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="text-[15px] text-[#1f2020]">
              {card.isError
                ? status === 403
                  ? "You don't have access to this card. It is private. Ask a job board admin or someone on the card to add you."
                  : status === 404
                    ? 'This card no longer exists.'
                    : errorText(card.error)
                : 'Loading the card…'}
            </p>
            <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-[#6a6b6d] hover:text-[#1f2020]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

function CardBody({
  card,
  seenAt,
  commentId,
  onClose,
  onTag,
}: {
  card: JbCard;
  seenAt: string | null;
  commentId?: string;
  onClose: () => void;
  onTag: (tag: string) => void;
}) {
  const board = useBoard().data;
  const feed = useFeed(card.id);
  const [tab, setTab] = useState<Tab>('comments');
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const move = useJbMutation((listId: string) => moveCard(card.id, listId, 0));
  const archive = useJbMutation((archived: boolean) => archiveCard(card.id, archived));
  const meId = board?.meId;

  const fresh = (feed.data?.comments ?? []).filter((c) => c.personId !== meId && (!seenAt || c.createdAt > seenAt)).length;
  const done = card.steps.filter((s) => s.doneAt).length;
  const colour = clientColour(card.client);

  const openFolder = async () => {
    setNotice(null);
    const win = window.open('', '_blank');
    try {
      const folder = await getFolder(card.id);
      if (win) win.location.href = folder.url;
      else window.open(folder.url, '_blank', 'noopener');
    } catch (e) {
      win?.close();
      setNotice(errorText(e));
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(cardUrl(card.id));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const tabs: { key: Tab; label: string; extra?: ReactNode }[] = [
    {
      key: 'comments',
      label: 'Comments',
      extra: (
        <>
          <Count on={tab === 'comments'}>{feed.data?.comments.length ?? 0}</Count>
          {fresh > 0 && <NewBadge n={fresh} />}
        </>
      ),
    },
    {
      key: 'checklist',
      label: 'Checklist',
      extra: (
        <Count on={tab === 'checklist'}>
          {done}/{card.steps.length}
        </Count>
      ),
    },
    { key: 'details', label: 'Job details' },
    { key: 'financials', label: 'Financials' },
    { key: 'settings', label: 'Settings' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={card.title}
      onMouseDown={(e) => e.stopPropagation()}
      className="mb-10 flex h-[min(1010px,calc(100vh-70px))] w-[880px] max-w-full flex-col overflow-hidden rounded-[14px] bg-[#f5f4f8] shadow-[0_20px_60px_rgba(20,10,30,0.35)]"
    >
      <div className="h-2 flex-none" style={{ background: colour }} />
      <div className="flex flex-none items-start gap-3.5 bg-white px-6 pb-1.5 pt-5">
        <ClientTile client={card.client} size={48} radius={8} />
        <div className="min-w-0 flex-1">
          <div
            className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.05em]"
            style={{ color: colour }}
          >
            {clientName(card.client)}
            {card.isPrivate && <PrivateLabel />}
          </div>
          <TitleEditor card={card} />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-[#5a5b5d]">
            <span>In list</span>
            <span className="relative inline-flex">
              <select
                aria-label="List"
                value={card.listId}
                onChange={(e) => move.mutate(e.target.value)}
                className="h-7 cursor-pointer appearance-none rounded-full bg-[#f3ecf8] pl-3 pr-7 text-[13px] font-medium text-ph-purple outline-none"
              >
                {board?.lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-[7px] h-[13px] w-[13px] text-ph-purple" />
            </span>
            <span className="text-[#c9c8cf]">|</span>
            <span>
              {card.createdInJustin ? 'Created in Justin' : 'Created on the board'}, {localDate(card.createdAt)}
            </span>
          </div>
          {notice && <p className="mt-1.5 text-[13px] text-[#a32117]">{notice}</p>}
          {move.isError && <p className="mt-1.5 text-[13px] text-[#a32117]">{errorText(move.error)}</p>}
        </div>
        <div className="flex flex-none gap-1.5">
          <button
            type="button"
            onClick={() => void openFolder()}
            className="inline-flex h-8 items-center gap-2 rounded-full bg-ph-purple px-3.5 text-[13px] font-semibold text-white hover:bg-ph-purple/90"
          >
            <Folder className="h-[15px] w-[15px]" />
            Open job folder
          </button>
          <GhostButton className="w-8 px-0" title={copied ? 'Link copied' : 'Copy link'} onClick={() => void copyLink()}>
            <Link2 className="h-[15px] w-[15px]" />
          </GhostButton>
          <GhostButton className="w-8 px-0" title="Close" onClick={onClose}>
            <X className="h-[15px] w-[15px]" />
          </GhostButton>
        </div>
      </div>
      {card.archived && (
        <div className="flex flex-none items-center gap-3 bg-[#fff6dc] px-6 py-2 text-[13px] text-[#7a4b00]">
          This card is archived.
          <GhostButton className="h-7" onClick={() => archive.mutate(false)} disabled={archive.isPending}>
            Restore
          </GhostButton>
        </div>
      )}
      <div className="flex flex-none gap-[34px] border-b border-[#e7e6eb] bg-white pl-[86px] pr-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              '-mb-px inline-flex items-center gap-[7px] border-b-[3px] px-0.5 py-3 text-base font-semibold',
              tab === t.key ? 'border-ph-purple text-ph-purple' : 'border-transparent text-[#6a6b6d] hover:text-[#1f2020]',
            )}
          >
            {t.label}
            {t.extra}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-5 pb-5 pt-[18px]">
        {tab === 'comments' && <CommentsTab card={card} feed={feed} seenAt={seenAt} fresh={fresh} commentId={commentId} />}
        {tab === 'checklist' && <ChecklistTab card={card} />}
        {tab === 'details' && <DetailsTab card={card} onTag={onTag} />}
        {tab === 'financials' && <FinancialsTab card={card} />}
        {tab === 'settings' && <SettingsTab card={card} onArchive={() => archive.mutate(!card.archived)} />}
      </div>
    </div>
  );
}

function Count({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-px text-xs font-semibold',
        on ? 'bg-[#f3ecf8] text-ph-purple' : 'bg-[#f1f0f4] text-[#5a5b5d]',
      )}
    >
      {children}
    </span>
  );
}

function NewBadge({ n }: { n: number }) {
  return <span className="rounded-full bg-ph-purple px-2 py-px text-[11px] font-semibold text-white">{n} new</span>;
}

function TitleEditor({ card }: { card: JbCard }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(card.title);
  const save = useJbMutation((t: string) =>
    editCard(card.id, { title: t, description: card.description, clientId: card.client?.id ?? null }),
  );

  const finish = () => {
    setEditing(false);
    const t = title.trim();
    if (t && t !== card.title) save.mutate(t);
    else setTitle(card.title);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === 'Enter') finish();
          if (e.key === 'Escape') {
            setTitle(card.title);
            setEditing(false);
          }
        }}
        className="w-full rounded-[6px] border border-ph-purple px-1.5 text-2xl font-semibold leading-[1.25] text-[#1f2020] outline-none"
      />
    );
  }

  return (
    <h2
      title="Click to edit the title"
      onClick={() => {
        setTitle(card.title);
        setEditing(true);
      }}
      className="cursor-text text-2xl font-semibold leading-[1.25] text-[#1f2020]"
    >
      {card.code && <span className="text-[#7a7b7d]">{card.code} | </span>}
      {card.title}
      {save.isError && <span className="ml-2 text-[13px] font-normal text-[#a32117]">{errorText(save.error)}</span>}
    </h2>
  );
}
