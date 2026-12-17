import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import {
  addComment,
  deleteComment,
  editComment,
  reactToComment,
  type JbCard,
  type JbComment,
  type JbCommentWrite,
  type JbFeed,
  type JbPerson,
} from '@/api/jobBoard';
import { errorText, useBoard, useJbMutation } from '@/hooks/useJobBoard';
import { cardUrl, firstName, linkSource, peopleById, whenLabel } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { Face } from './bits';
import { CommentBox } from './CommentBox';
import { FileBadge } from './FileBadge';

const EMOJIS = ['👍', '✅', '👀', '🎉', '❤️', '😂'];

type Item = { kind: 'comment'; at: string; comment: JbComment } | { kind: 'activity'; at: string; id: string; personId: string | null; text: string };

export function CommentsTab({
  card,
  feed,
  seenAt,
  fresh,
  commentId,
}: {
  card: JbCard;
  feed: UseQueryResult<JbFeed>;
  seenAt: string | null;
  fresh: number;
  commentId?: string;
}) {
  const board = useBoard().data;
  const [showActivity, setShowActivity] = useState(true);
  const [reply, setReply] = useState<{ text: string; personId: string; n: number } | null>(null);
  const add = useJbMutation((data: JbCommentWrite) => addComment(card.id, data));
  const scroller = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  const people = peopleById(board?.people ?? []);
  const meId = board?.meId;

  const items: Item[] = [
    ...(feed.data?.comments ?? []).map((c) => ({ kind: 'comment' as const, at: c.createdAt, comment: c })),
    ...(showActivity ? (feed.data?.activity ?? []) : []).map((a) => ({ kind: 'activity' as const, ...a })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const isFresh = (i: Item) => i.kind === 'comment' && i.comment.personId !== meId && (!seenAt || i.comment.createdAt > seenAt);
  const lastFresh = items.reduce((last, item, index) => (isFresh(item) ? index : last), -1);

  useEffect(() => {
    if (scrolled.current || !feed.data || !scroller.current) return;
    scrolled.current = true;
    const target = commentId ? scroller.current.querySelector(`[data-comment="${commentId}"]`) : null;
    if (target) target.scrollIntoView({ block: 'center' });
  }, [feed.data, commentId]);

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-[12px] border border-[#e7e6eb] bg-[#f5f0fa] px-[18px] py-4">
      <div className="mb-2.5 flex flex-none items-center gap-2">
        <h3 className="text-[15px] font-semibold text-[#1f2020]">
          Comments <span className="font-medium text-[#6a6b6d]">{feed.data?.comments.length ?? 0}</span>
        </h3>
        {fresh > 0 && <span className="rounded-full bg-ph-purple px-2 py-px text-[11px] font-semibold text-white">{fresh} new</span>}
        <span className="flex-1" />
        <button type="button" onClick={() => setShowActivity((s) => !s)} className="text-xs text-[#6a6b6d] hover:text-[#1f2020]">
          {showActivity ? 'Hide activity' : 'Show activity'}
        </button>
      </div>
      <div className="mb-3 flex-none">
        <CommentBox
          cardId={card.id}
          submitLabel="Send"
          pending={add.isPending}
          focusKey={reply}
          onSubmit={(data, reset) =>
            add.mutate(data, {
              onSuccess: () => {
                reset();
                requestAnimationFrame(() => {
                  if (scroller.current) scroller.current.scrollTop = 0;
                });
              },
            })
          }
        />
        {add.isError && <p className="mt-1.5 text-[13px] text-[#a32117]">{errorText(add.error)}</p>}
      </div>
      <div ref={scroller} className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
        {feed.isLoading && <p className="text-[13px] text-[#6a6b6d]">Loading comments…</p>}
        {feed.isError && <p className="text-[13px] text-[#a32117]">{errorText(feed.error)}</p>}
        {feed.data && items.length === 0 && <p className="text-[13px] text-[#6a6b6d]">No comments yet.</p>}
        {items.map((item, index) => (
          <Fragment key={item.kind === 'comment' ? item.comment.id : item.id}>
            {item.kind === 'comment' ? (
              <CommentItem
                cardId={card.id}
                comment={item.comment}
                people={people}
                meId={meId}
                highlighted={item.comment.id === commentId}
                onReply={(person) => setReply((r) => ({ text: `@${firstName(person.name)}`, personId: person.id, n: (r?.n ?? 0) + 1 }))}
              />
            ) : (
              <div className="pb-2 pl-[42px] pt-1 text-xs text-[#6a6b6d]">
                {item.personId ? firstName(people.get(item.personId)?.name ?? 'Someone') : 'Someone'} {item.text}
              </div>
            )}
            {index === lastFresh && fresh > 0 && (
              <div data-marker className="my-2 flex items-center gap-2.5 text-xs font-medium text-ph-purple">
                <span className="h-0.5 flex-1 bg-ph-purple" />
                {fresh} new above, older below
                <span className="h-0.5 flex-1 bg-ph-purple" />
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </section>
  );
}

const EMOJI_CODES: Record<string, string> = {
  'smile': '😄',
  'thumbsup': '👍',
  '+1': '👍',
  'heart': '❤️',
  'pray': '🙏',
  'laughing': '😆',
  'joy': '😂',
  'facepalm': '🤦',
  'kissing_heart': '😘',
  'grimacing': '😬',
  'grin': '😁',
  'grinning': '😀',
  'smiley': '😃',
  'sweat_smile': '😅',
  'star2': '🌟',
  'heart_eyes': '😍',
  'wink': '😉',
  'confused': '😕',
  'blush': '😊',
  'full_moon': '🌕',
  'ok_hand': '👌',
  'frowning': '😦',
  'sunglasses': '😎',
  'purple_heart': '💜',
  'tada': '🎉',
  'star': '⭐',
  'blue_heart': '💙',
  'scream': '😱',
  'sparkling_heart': '💖',
  'weary': '😩',
  'dizzy_face': '😵',
  'smile_cat': '😸',
  'expressionless': '😑',
  'sob': '😭',
  'tired_face': '😫',
  'unamused': '😒',
  'stuck_out_tongue_winking_eye': '😜',
  'cry': '😢',
  'skull': '💀',
  'hearts': '♥️',
  'astonished': '😲',
  'warning': '⚠️',
  'clap': '👏',
  'christmas_tree': '🎄',
  'sweat_drops': '💦',
  'boom': '💥',
  'anguished': '😧',
  'two_hearts': '💕',
  'heartpulse': '💗',
  'kiss': '💋',
  'heart_eyes_cat': '😻',
  'kissing_closed_eyes': '😚',
  'hammer': '🔨',
  'fireworks': '🎆',
  'love_letter': '💌',
  'phone': '☎️',
  'disappointed_relieved': '😥',
  'rage': '😡',
  'worried': '😟',
  'sleepy': '😪',
  'construction': '🚧',
  'angry': '😠',
};

const LINK = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/g;

function rich(text: string, key: string): ReactNode[] {
  return text.split(LINK).map((part, i) =>
    i % 2 === 1 ? (
      <a
        key={`${key}-${i}`}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="text-ph-purple underline decoration-ph-purple/40 underline-offset-2 hover:decoration-ph-purple"
      >
        {part}
      </a>
    ) : (
      part.replace(/:([a-z0-9_+-]+):/g, (whole, code: string) => EMOJI_CODES[code] ?? whole)
    ),
  );
}

function Body({ comment, people }: { comment: JbComment; people: Map<string, JbPerson> }) {
  const names = comment.mentionIds
    .map((id) => people.get(id))
    .filter((p): p is JbPerson => !!p)
    .map((p) => `@${firstName(p.name)}`);
  if (names.length === 0) return <>{rich(comment.body, 'b')}</>;
  const pattern = new RegExp(`(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  const parts: ReactNode[] = comment.body.split(pattern).map((part, i) =>
    names.includes(part) ? (
      <span key={i} className="rounded-[4px] bg-[#f3ecf8] px-1 text-ph-purple">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{rich(part, String(i))}</Fragment>
    ),
  );
  return <>{parts}</>;
}

function CommentItem({
  cardId,
  comment,
  people,
  meId,
  highlighted,
  onReply,
}: {
  cardId: string;
  comment: JbComment;
  people: Map<string, JbPerson>;
  meId: string | undefined;
  highlighted: boolean;
  onReply: (person: JbPerson) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reacting, setReacting] = useState(false);
  const [copied, setCopied] = useState(false);
  const edit = useJbMutation((data: JbCommentWrite) => editComment(comment.id, data));
  const remove = useJbMutation(() => deleteComment(comment.id));
  const react = useJbMutation((emoji: string) => reactToComment(comment.id, emoji));
  const author = comment.personId ? people.get(comment.personId) : undefined;
  const name = author ? firstName(author.name) : (comment.authorName ?? 'Former staff');
  const mine = !!meId && comment.personId === meId;
  const error = edit.error ?? remove.error ?? react.error;

  const act = 'cursor-pointer hover:text-[#1f2020]';

  return (
    <div data-comment={comment.id} className={cn(
        'mb-1.5 flex gap-3 rounded-[8px] bg-white px-2.5 py-[9px] shadow-[0_1px_2px_rgba(60,30,90,0.14)]',
        highlighted && 'outline outline-2 outline-ph-purple/50',
      )}>
      {author ? (
        <Face person={author} size={30} />
      ) : (
        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#9a9a9f] text-[11px] font-semibold text-white">
          {name.slice(0, 2).toUpperCase()}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <span className="text-[13px] font-semibold text-[#1f2020]">{name}</span>
        <span className="ml-1.5 text-xs text-[#6a6b6d]">
          {whenLabel(comment.createdAt)}
          {comment.editedAt && ' (edited)'}
        </span>
        {editing ? (
          <div className="mt-1.5">
            <CommentBox
              cardId={cardId}
              initial={comment}
              submitLabel="Save"
              pending={edit.isPending}
              onCancel={() => setEditing(false)}
              onSubmit={(data) => edit.mutate(data, { onSuccess: () => setEditing(false) })}
            />
          </div>
        ) : (
          <>
            {comment.body && (
              <p className="mb-1 mt-[3px] whitespace-pre-wrap break-words font-[system-ui,-apple-system,'Segoe_UI',Roboto,sans-serif] text-sm font-semibold leading-[1.3] tracking-[-0.01em] text-[#2f3030]">
                <Body comment={comment} people={people} />
              </p>
            )}
            {comment.attachments.map((a) => (
              <a
                key={a.id}
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="mb-1.5 mr-1.5 mt-1 inline-flex max-w-full items-center gap-2 rounded-[8px] border border-[#e7e6eb] py-1.5 pl-1.5 pr-2.5 text-[13px] font-semibold text-[#1f2020] hover:border-ph-purple/40"
              >
                <FileBadge name={a.title} />
                <span className="min-w-0 truncate">{a.title}</span>
                <small className="shrink-0 text-[11px] font-medium text-[#6a6b6d]">{linkSource(a.url)}</small>
              </a>
            ))}
          </>
        )}
        {!editing && (
          <div className="relative flex flex-wrap items-center gap-3 text-xs text-[#6a6b6d]">
            {comment.reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                title={r.personIds.map((id) => people.get(id)?.name ?? 'Former staff').join(', ')}
                onClick={() => react.mutate(r.emoji)}
                className={cn(
                  'rounded-full px-1.5',
                  meId && r.personIds.includes(meId) ? 'bg-[#f3ecf8] text-ph-purple' : 'hover:bg-[#f1f0f4]',
                )}
              >
                {r.emoji} {r.personIds.length}
              </button>
            ))}
            <span className={act} onClick={() => setReacting((v) => !v)}>
              React
            </span>
            {author && (
              <span className={act} onClick={() => onReply(author)}>
                Reply
              </span>
            )}
            <span
              className={act}
              onClick={() =>
                void navigator.clipboard.writeText(cardUrl(cardId, comment.id)).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                })
              }
            >
              {copied ? 'Link copied' : 'Copy link'}
            </span>
            {mine && (
              <>
                <span className={act} onClick={() => setEditing(true)}>
                  Edit
                </span>
                {confirming ? (
                  <span className="text-[#a32117]">
                    Delete this comment?{' '}
                    <span className="cursor-pointer font-semibold underline" onClick={() => remove.mutate(undefined)}>
                      Delete
                    </span>{' '}
                    <span className={`text-[#6a6b6d] ${act}`} onClick={() => setConfirming(false)}>
                      Cancel
                    </span>
                  </span>
                ) : (
                  <span className={act} onClick={() => setConfirming(true)}>
                    Delete
                  </span>
                )}
              </>
            )}
            {reacting && (
              <span className="absolute left-0 top-full z-10 mt-2 flex gap-1 rounded-full border border-[#e7e6eb] bg-white px-2 py-1 shadow-lg">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-label={`React with ${e}`}
                    onClick={() => {
                      react.mutate(e);
                      setReacting(false);
                    }}
                    className="rounded-full px-1 text-base hover:bg-[#f1f0f4]"
                  >
                    {e}
                  </button>
                ))}
              </span>
            )}
          </div>
        )}
        {error && <p className="mt-1 text-[13px] text-[#a32117]">{errorText(error)}</p>}
      </div>
    </div>
  );
}
