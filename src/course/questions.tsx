import {
  Fragment,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  BlankBlock,
  CheckBlock,
  DragBlock,
  GradedBlock,
  LikertBlock,
  MatchBlock,
  ResultsBlock,
  SliderBlock,
  WrittenBlock,
} from './doc';
import type { BlockContext } from './context';
import { BLANK, blankAnswers } from './grading';
import { sanitizeHtml } from './sanitize';
import { stripTags } from './text';
import { BUTTON_MARGIN, px } from './typography';
import { boxClass, itemCss, JUSTIFY, lookVars, partCss } from './looks';
import { shuffled } from './util';

function QuestionFrame({
  block,
  ctx,
  prompt,
  hint,
  response,
  correct,
  ready,
  wrong,
  onReset,
  onStartOver,
  children,
}: {
  block: GradedBlock;
  ctx: BlockContext;
  prompt: string;
  hint?: string;
  response: string[];
  correct: boolean;
  ready: boolean;
  wrong?: string;
  onReset: () => void;
  onStartOver?: () => void;
  children: (state: { locked: boolean; submitted: boolean }) => ReactNode;
}) {
  const [answered, setSubmitted] = useState(!!ctx.answers[block.id]);
  const [popupOpen, setPopupOpen] = useState(false);
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const grab = useRef<{ x: number; y: number } | null>(null);
  const self = useRef<HTMLDivElement>(null);
  const submitted = answered || !!ctx.showFeedback;
  const shownCorrect = correct && !ctx.showFeedback;
  const longest = [block.feedbackCorrect, block.feedbackWrong].reduce((a, b) =>
    b.length > a.length ? b : a,
  );
  const retryable = submitted && !correct && !ctx.showFeedback && !ctx.edit;
  const locked = (submitted && !retryable) || ctx.edit;
  const look = block.look ?? {};
  const popup = look.feedback === 'popup';
  const align = JUSTIFY[look.submitAlign ?? 'left'];
  const accent = look.colour ? ({ '--cp-accent': look.colour } as CSSProperties) : {};
  const margin = (look.buttonMargin ?? BUTTON_MARGIN)
    .map((n) => `calc(${n} * var(--px, 1px))`)
    .join(' ');
  const row = { margin, width: 'auto', alignSelf: 'stretch' };
  const [kept, setKept] = useState<string | null>(null);
  const retry = () => {
    setKept(block.keepFeedback && !correct ? (wrong ?? block.feedbackWrong) : null);
    setPopupOpen(false);
    setSubmitted(false);
    onReset();
  };
  const message = (
    <div
      className={`cp-fb ${shownCorrect ? 'cp-fb-ok' : 'cp-fb-bad'}`}
      style={partCss(ctx, look.feedbackStyle)}
    >
      {ctx.showFeedback
        ? longest
        : correct
          ? block.feedbackCorrect
          : (wrong ?? block.feedbackWrong)}
    </div>
  );
  const tryAgain = (
    <>
      <button
        type="button"
        className={`cp-btn ${onStartOver ? 'cp-btn-solid' : 'cp-btn-outline'}`}
        style={partCss(ctx, look.buttonStyle)}
        onClick={retry}
      >
        Try again
      </button>
      {onStartOver && (
        <button
          type="button"
          className="cp-btn cp-btn-outline"
          style={partCss(ctx, look.buttonStyle)}
          onClick={() => {
            retry();
            onStartOver();
          }}
        >
          Start over
        </button>
      )}
    </>
  );
  const submit = (style: CSSProperties) => (
    <button
      type="button"
      className="cp-btn cp-btn-solid"
      style={style}
      disabled={!ready || ctx.edit}
      title={ready ? undefined : 'Answer the question first'}
      onClick={() => {
        setKept(null);
        setSubmitted(true);
        if (popup) {
          setShift({ x: 0, y: 0 });
          setPopupOpen(true);
        }
        ctx.answer(block.id, response, correct);
      }}
    >
      {block.submitLabel || 'Submit'}
    </button>
  );
  const player = self.current?.closest<HTMLElement>('.cp');
  return (
    <div
      ref={self}
      className={`cp-check${look.card === false ? ' cp-bare' : ''}${look.answers === 'buttons' ? ' cp-pills' : ''}`}
      style={lookVars(look)}
    >
      <p
        className="cp-q"
        style={partCss(ctx, look.questionStyle)}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(prompt) }}
      />
      {hint && (
        <p className="cp-hint" style={partCss(ctx, look.hintStyle)}>
          {hint}
        </p>
      )}
      <div className={look.beside ? 'cp-qbody cp-aside' : 'cp-qbody'}>
        <div
          style={{ display: 'contents' }}
          onPointerDownCapture={retryable ? retry : undefined}
          onKeyDownCapture={retryable ? (e) => e.key !== 'Tab' && retry() : undefined}
        >
          {children({ locked, submitted })}
        </div>
        {submitted && !popup && (
          <div className="cp-fbrow cp-squeeze" style={row}>
            {message}
            {!shownCorrect && tryAgain}
          </div>
        )}
        {submitted && popup && !shownCorrect && (
          <div className="cp-fbrow" style={{ ...row, justifyContent: align }}>
            {tryAgain}
          </div>
        )}
        {!submitted && kept && (
          <div className="cp-fbrow cp-squeeze" style={row}>
            <div className="cp-fb cp-fb-bad" style={partCss(ctx, look.feedbackStyle)}>
              {kept}
            </div>
            {submit(partCss(ctx, look.buttonStyle))}
          </div>
        )}
        {((!submitted && !kept) || (submitted && popup && shownCorrect)) &&
          submit({
            ...partCss(ctx, look.buttonStyle),
            alignSelf: align,
            justifySelf: align,
            margin,
            visibility: submitted ? 'hidden' : undefined,
          })}
      </div>
      {popupOpen &&
        player &&
        createPortal(
          <div className="cp-layer" style={accent} onClick={() => setPopupOpen(false)}>
            <div
              className="cp-layer-card cp-fbcard"
              role="dialog"
              aria-modal="true"
              style={{ translate: `${shift.x}px ${shift.y}px` }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                grab.current = { x: e.clientX - shift.x, y: e.clientY - shift.y };
              }}
              onPointerMove={(e) => {
                const g = grab.current;
                if (g) setShift({ x: e.clientX - g.x, y: e.clientY - g.y });
              }}
              onPointerUp={() => (grab.current = null)}
              onPointerCancel={() => (grab.current = null)}
            >
              {message}
              <div className="cp-fbactions">
                {correct ? (
                  <button
                    type="button"
                    className="cp-btn cp-btn-solid"
                    style={partCss(ctx, look.buttonStyle)}
                    onClick={() => setPopupOpen(false)}
                  >
                    OK
                  </button>
                ) : onStartOver ? (
                  tryAgain
                ) : (
                  <button
                    type="button"
                    className="cp-btn cp-btn-solid"
                    style={partCss(ctx, look.buttonStyle)}
                    onClick={retry}
                  >
                    Try again
                  </button>
                )}
              </div>
            </div>
          </div>,
          player,
        )}
    </div>
  );
}

export function CheckView({ block, ctx }: { block: CheckBlock; ctx: BlockContext }) {
  const cols = block.look?.answerColumns;
  const [selected, setSelected] = useState<string[]>(ctx.answers[block.id]?.selected ?? []);
  const options = useMemo(
    () => (block.shuffle && !ctx.edit ? shuffled(block.options) : block.options),
    [block.options, block.shuffle, ctx.edit],
  );
  const correctIds = block.options.filter((o) => o.correct).map((o) => o.id);
  const correct =
    selected.length === correctIds.length && correctIds.every((id) => selected.includes(id));

  return (
    <QuestionFrame
      block={block}
      ctx={ctx}
      prompt={block.question}
      hint={block.multiple ? 'Select all that apply.' : undefined}
      response={selected}
      correct={correct}
      ready={selected.length > 0}
      onReset={() => setSelected([])}
    >
      {({ locked, submitted }) => (
        <div
          className={`cp-opts${
            cols
              ? ' cp-opts-cols'
              : options.every((o) => o.text.length <= 20)
                ? ' cp-opts-short'
                : ''
          }`}
          style={
            cols
              ? {
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${Math.ceil(options.length / cols)}, auto)`,
                }
              : undefined
          }
        >
          {options.map((o) => {
            const on = selected.includes(o.id);
            const mark = submitted && on ? (o.correct ? ' cp-right' : ' cp-wrong') : '';
            return (
              <button
                key={o.id}
                type="button"
                className={`cp-opt${on ? ' cp-on' : ''}${mark}`}
                style={itemCss(ctx, block.look?.answerStyle)}
                aria-pressed={on}
                onClick={() =>
                  !locked &&
                  setSelected((s) =>
                    block.multiple ? (on ? s.filter((x) => x !== o.id) : [...s, o.id]) : [o.id],
                  )
                }
              >
                <span className={block.multiple ? 'cp-box' : 'cp-dot'} />
                <span>{o.text}</span>
              </button>
            );
          })}
        </div>
      )}
    </QuestionFrame>
  );
}

type Placement = Record<string, string>;

const toPlacement = (saved: string[] | undefined): Placement =>
  Object.fromEntries((saved ?? []).map((p) => p.split('=') as [string, string]));

const fromPlacement = (p: Placement) =>
  Object.entries(p)
    .filter(([, zone]) => zone)
    .map(([item, zone]) => `${item}=${zone}`);

function frameOf(root: Element) {
  for (let el: Element | null = root; el; el = el.parentElement) {
    const css = getComputedStyle(el);
    if (css.transform === 'none' && css.scale === 'none' && css.translate === 'none') continue;
    const box = el.getBoundingClientRect();
    const s = (el as HTMLElement).offsetWidth ? box.width / (el as HTMLElement).offsetWidth : 1;
    return { x: box.left, y: box.top, s: s || 1 };
  }
  return { x: 0, y: 0, s: 1 };
}

const zoneAt = (x: number, y: number) =>
  document
    .elementsFromPoint(x, y)
    .find((el) => el instanceof HTMLElement && el.dataset.zone !== undefined) as
    | HTMLElement
    | undefined;

function useDnd(locked: boolean, place: (itemId: string, zoneId: string) => void) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [ghost, setGhost] = useState<{
    text: string;
    x: number;
    y: number;
    root: Element;
    fontSize: string;
  } | null>(null);

  const tile = (id: string, text: string) => ({
    'aria-pressed': selected === id,
    onClick: (e: ReactMouseEvent) => e.stopPropagation(),
    onPointerDown: (e: ReactPointerEvent) => {
      if (locked || e.button !== 0) return;
      const sx = e.clientX;
      const sy = e.clientY;
      const root = e.currentTarget.closest('.cp') ?? document.body;
      const fontSize = getComputedStyle(e.currentTarget).fontSize;
      const frame = frameOf(root);
      let moved = false;
      const move = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        moved = true;
        setHot(zoneAt(ev.clientX, ev.clientY)?.dataset.zone ?? null);
        setGhost({
          text,
          x: (ev.clientX - frame.x) / frame.s,
          y: (ev.clientY - frame.y) / frame.s,
          root,
          fontSize,
        });
      };
      const up = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', move);
        setGhost(null);
        setHot(null);
        if (!moved) {
          setSelected((s) => (s === id ? null : id));
          return;
        }
        const zone = zoneAt(ev.clientX, ev.clientY);
        if (zone) place(id, zone.dataset.zone ?? '');
        setSelected(null);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up, { once: true });
    },
  });

  const zone = (zoneId: string) => ({
    'data-zone': zoneId,
    'data-hot': hot === zoneId ? '' : undefined,
    'data-armed': selected && !locked ? '' : undefined,
    onClick: () => {
      if (!selected || locked) return;
      place(selected, zoneId);
      setSelected(null);
    },
  });

  const ghostEl =
    ghost &&
    createPortal(
      <span
        className="cp-tile cp-ghost"
        style={{ left: ghost.x, top: ghost.y, fontSize: ghost.fontSize }}
      >
        {ghost.text}
      </span>,
      ghost.root,
    );

  return { tile, zone, ghostEl, selected };
}

function DragBoard({
  items,
  zones,
  placement,
  setPlacement,
  locked,
  marks,
  layout,
  image,
  headings,
  itemStyle,
  labelStyle,
  headStyle,
}: {
  items: { id: string; text: string }[];
  zones: {
    id: string;
    label: string;
    capacity: number;
    rect?: { x: number; y: number; w: number; h: number };
  }[];
  placement: Placement;
  setPlacement: Dispatch<SetStateAction<Placement>>;
  locked: boolean;
  marks: Record<string, boolean> | null;
  layout: 'slots' | 'image' | 'groups' | 'pairs' | 'table';
  image?: string;
  headings?: [string, string];
  itemStyle?: CSSProperties;
  labelStyle?: CSSProperties;
  headStyle?: CSSProperties;
}) {
  const place = (itemId: string, zoneId: string) =>
    setPlacement((now) => {
      const next = { ...now, [itemId]: zoneId };
      const zone = zones.find((z) => z.id === zoneId);
      if (zone && zone.capacity === 1)
        for (const [other, z] of Object.entries(next))
          if (other !== itemId && z === zoneId) next[other] = '';
      return next;
    });
  const dnd = useDnd(locked, place);
  const tileEl = (it: { id: string; text: string }) => (
    <span
      key={it.id}
      className={[
        'cp-tile',
        dnd.selected === it.id && 'cp-tile-on',
        marks && (marks[it.id] ? 'cp-right' : 'cp-wrong'),
        locked && 'cp-tile-locked',
      ]
        .filter(Boolean)
        .join(' ')}
      style={itemStyle}
      {...dnd.tile(it.id, it.text)}
    >
      {it.text}
    </span>
  );
  const inZone = (zoneId: string) => items.filter((it) => (placement[it.id] ?? '') === zoneId);
  const longest = items.reduce((a, b) => (b.text.length > a.length ? b.text : a), '');
  const filled = (zoneId: string) => {
    const here = inZone(zoneId);
    if (here.length) return here.map(tileEl);
    return (
      <span className="cp-tile cp-tile-ghost" style={itemStyle} aria-hidden="true">
        {longest}
      </span>
    );
  };

  return (
    <div className={`cp-dnd cp-dnd-${layout}`}>
      {layout === 'image' && image ? (
        <div className="cp-dnd-image">
          <img src={image} alt="" />
          {zones.map((z) => (
            <div
              key={z.id}
              className="cp-zone cp-zone-abs"
              style={{
                left: `${z.rect!.x}%`,
                top: `${z.rect!.y}%`,
                width: `${z.rect!.w}%`,
                height: `${z.rect!.h}%`,
              }}
              {...dnd.zone(z.id)}
            >
              {inZone(z.id).map(tileEl)}
            </div>
          ))}
        </div>
      ) : layout === 'table' ? (
        <div className="cp-table">
          {headings?.some(Boolean) && (
            <div className="cp-table-row cp-table-head" style={headStyle}>
              <span>{headings[0]}</span>
              <span>{headings[1]}</span>
            </div>
          )}
          {zones.map((z) => (
            <div key={z.id} className="cp-table-row">
              <div className="cp-zone" {...dnd.zone(z.id)}>
                {filled(z.id)}
              </div>
              <span className="cp-table-text" style={labelStyle}>
                {z.label}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="cp-zones">
          {zones.map((z) => (
            <div key={z.id} className="cp-zonewrap">
              {z.label && (
                <span className="cp-zone-label" style={labelStyle}>
                  {z.label}
                </span>
              )}
              <div className="cp-zone" {...dnd.zone(z.id)}>
                {z.capacity === 1 ? filled(z.id) : inZone(z.id).map(tileEl)}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="cp-zone cp-bank" {...dnd.zone('')}>
        {items.map((it) =>
          (placement[it.id] ?? '') === '' ? (
            tileEl(it)
          ) : marks ? null : (
            <span
              key={it.id}
              className="cp-tile cp-tile-ghost"
              style={itemStyle}
              aria-hidden="true"
            >
              {it.text}
            </span>
          ),
        )}
      </div>
      {dnd.ghostEl}
    </div>
  );
}

function startOrder(block: DragBlock, saved: string[] | undefined, edit: boolean): string[] {
  const ids = block.items.map((i) => i.id);
  const slots = toPlacement(saved);
  if (ids.every((id) => slots[id]))
    return [...ids].sort((a, b) => Number(slots[a].slice(1)) - Number(slots[b].slice(1)));
  if (edit || ids.length < 2) return ids;
  let out = shuffled(ids);
  while (out.every((id, i) => id === ids[i])) out = shuffled(ids);
  return out;
}

function OrderView({ block, ctx }: { block: DragBlock; ctx: BlockContext }) {
  const [order, setOrder] = useState(() =>
    startOrder(block, ctx.answers[block.id]?.selected, ctx.edit),
  );
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);
  const grab = useRef<{ y0: number; top0: number } | null>(null);
  const rows = useRef<Record<string, HTMLDivElement | null>>({});
  const right = block.items.map((i) => i.id);
  const open = !!block.anyOrder;
  const correct = open || order.every((id, i) => id === right[i]);
  const text = (id: string) => block.items.find((i) => i.id === id)?.text ?? '';
  const miss = order.findIndex((id, i) => id !== right[i]);
  const nextHint =
    miss < 0
      ? undefined
      : `${block.feedbackWrong} Perhaps ${text(right[miss])} would go above ${text(order[miss])}?`;
  const move = (from: number, to: number) =>
    setOrder((now) => {
      const next = [...now];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });

  const onMove = (e: ReactPointerEvent, id: string) => {
    const g = grab.current;
    const el = rows.current[id];
    if (!g || !el || !drag) return;
    const box = el.getBoundingClientRect();
    const scale = box.height / el.offsetHeight || 1;
    const top = g.top0 + (e.clientY - g.y0);
    const natural = box.top - drag.dy * scale;
    const i = order.indexOf(id);
    const below = rows.current[order[i + 1]]?.getBoundingClientRect();
    const above = rows.current[order[i - 1]]?.getBoundingClientRect();
    const mid = top + box.height / 2;
    if (below && mid > below.top + below.height / 2) {
      move(i, i + 1);
      setDrag({ id, dy: (top - (natural + below.height + (below.top - box.bottom))) / scale });
    } else if (above && mid < above.top + above.height / 2) {
      move(i, i - 1);
      setDrag({ id, dy: (top - (natural - above.height - (box.top - above.bottom))) / scale });
    } else setDrag({ id, dy: (top - natural) / scale });
  };

  return (
    <QuestionFrame
      block={block}
      ctx={ctx}
      prompt={block.prompt}
      hint="Drag the items into order, or use the arrows."
      response={order.map((id, i) => `${id}=s${i}`)}
      correct={correct}
      ready
      wrong={nextHint}
      onReset={() => {}}
      onStartOver={() => setOrder(startOrder(block, undefined, false))}
    >
      {({ locked, submitted }) => (
        <div className={`cp-order${submitted && correct && !open ? ' cp-right' : ''}`}>
          {order.map((id, i) => (
            <div key={id} className="cp-order-row">
              <span className="cp-order-num" style={partCss(ctx, block.look?.labelStyle)}>
                {i + 1}.
              </span>
              <div
                ref={(el) => {
                  rows.current[id] = el;
                }}
                className={`cp-order-item${drag?.id === id ? ' cp-dragging' : ''}`}
                style={{
                  ...itemCss(ctx, block.look?.answerStyle),
                  translate: drag?.id === id ? `0 ${drag.dy}px` : undefined,
                  cursor: locked ? 'default' : undefined,
                }}
                onPointerDown={(e) => {
                  if (locked || (e.target as HTMLElement).closest('button')) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  grab.current = {
                    y0: e.clientY,
                    top0: e.currentTarget.getBoundingClientRect().top,
                  };
                  setDrag({ id, dy: 0 });
                }}
                onPointerMove={(e) => onMove(e, id)}
                onPointerUp={() => {
                  grab.current = null;
                  setDrag(null);
                }}
                onPointerCancel={() => {
                  grab.current = null;
                  setDrag(null);
                }}
              >
                <span className="cp-order-text">{text(id)}</span>
                <button
                  type="button"
                  className="cp-order-move"
                  aria-label={`Move ${text(id)} up`}
                  disabled={locked || i === 0}
                  onClick={() => move(i, i - 1)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 15l6-6 6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="cp-order-move"
                  aria-label={`Move ${text(id)} down`}
                  disabled={locked || i === order.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </QuestionFrame>
  );
}

export function DragView({ block, ctx }: { block: DragBlock; ctx: BlockContext }) {
  if (block.style === 'order') return <OrderView block={block} ctx={ctx} />;
  return <BoardView block={block} ctx={ctx} />;
}

function BoardView({ block, ctx }: { block: DragBlock; ctx: BlockContext }) {
  const [placement, setPlacement] = useState<Placement>(
    toPlacement(ctx.answers[block.id]?.selected),
  );
  const items = useMemo(
    () => (ctx.edit ? block.items : shuffled(block.items)),
    [block.items, ctx.edit],
  );

  const zones =
    block.style === 'order'
      ? block.items.map((_, i) => ({ id: `s${i}`, label: String(i + 1), capacity: 1 }))
      : block.style === 'targets'
        ? block.targets.map((t) => ({ id: t.id, label: t.label, capacity: 1, rect: t }))
        : block.groups.map((g) => ({ id: g.id, label: g.label, capacity: Infinity }));

  const wanted = (itemId: string, index: number) =>
    block.style === 'order'
      ? `s${index}`
      : (block.items.find((i) => i.id === itemId)?.target ?? '');
  const marks = Object.fromEntries(
    block.items.map((it, i) => [it.id, (placement[it.id] ?? '') === wanted(it.id, i)]),
  );
  const correct = Object.values(marks).every(Boolean);
  const placed = block.items.filter((it, i) => wanted(it.id, i) !== '' && placement[it.id]).length;

  return (
    <QuestionFrame
      block={block}
      ctx={ctx}
      prompt={block.prompt}
      hint="Drag each item into place, or tap an item then tap where it goes."
      response={fromPlacement(placement)}
      correct={correct}
      ready={placed > 0}
      onReset={() => setPlacement({})}
    >
      {({ locked, submitted }) => (
        <DragBoard
          items={items}
          zones={zones}
          placement={placement}
          setPlacement={setPlacement}
          locked={locked}
          marks={submitted ? marks : null}
          layout={
            block.style === 'order' ? 'slots' : block.style === 'targets' ? 'image' : 'groups'
          }
          image={block.src}
          itemStyle={itemCss(ctx, block.look?.answerStyle)}
          labelStyle={partCss(ctx, block.look?.labelStyle)}
        />
      )}
    </QuestionFrame>
  );
}

export function MatchView({ block, ctx }: { block: MatchBlock; ctx: BlockContext }) {
  const [placement, setPlacement] = useState<Placement>(
    toPlacement(ctx.answers[block.id]?.selected),
  );
  const rights = useMemo(
    () =>
      (ctx.edit ? block.pairs : shuffled(block.pairs)).map((p) => ({ id: p.id, text: p.right })),
    [block.pairs, ctx.edit],
  );
  const grid = block.mode === 'grid';
  const columns = block.columns ?? [];
  const marks = Object.fromEntries(
    block.pairs.map((p) => [p.id, grid ? placement[p.id] === p.right : placement[p.id] === p.id]),
  );
  const correct = Object.values(marks).every(Boolean);
  const ready = grid
    ? block.pairs.every((p) => placement[p.id])
    : Object.values(placement).some(Boolean);

  return (
    <QuestionFrame
      block={block}
      ctx={ctx}
      prompt={block.prompt}
      hint={
        block.mode === 'drag' ? 'Drag each answer next to its pair, or tap then tap.' : undefined
      }
      response={fromPlacement(placement)}
      correct={correct}
      ready={ready}
      onReset={() => setPlacement({})}
    >
      {({ locked, submitted }) =>
        grid ? (
          <div
            className="cp-grid"
            role="group"
            style={{ gridTemplateColumns: `minmax(0, 1fr) repeat(${columns.length}, auto)` }}
          >
            <span />
            {columns.map((c, i) => (
              <span
                key={i}
                className="cp-grid-head"
                style={itemCss(ctx, block.look?.answerStyle)}
              >
                {c}
              </span>
            ))}
            {block.pairs.map((p) => (
              <Fragment key={p.id}>
                <span className="cp-grid-label" style={partCss(ctx, block.look?.labelStyle)}>
                  {p.left}
                </span>
                {columns.map((c, i) => {
                  const on = placement[p.id] === c;
                  const mark = submitted && on ? (marks[p.id] ? ' cp-right' : ' cp-wrong') : '';
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`cp-grid-cell${on ? ' cp-on' : ''}${mark}`}
                      aria-pressed={on}
                      aria-label={`${p.left}: ${c}`}
                      disabled={locked}
                      onClick={() => setPlacement((now) => ({ ...now, [p.id]: c }))}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        ) : block.mode === 'drag' ? (
          <DragBoard
            items={rights}
            zones={block.pairs.map((p) => ({ id: p.id, label: p.left, capacity: 1 }))}
            placement={placement}
            setPlacement={setPlacement}
            locked={locked}
            marks={submitted ? marks : null}
            layout={block.table ? 'table' : 'pairs'}
            headings={block.headings}
            itemStyle={itemCss(ctx, block.look?.answerStyle)}
            labelStyle={partCss(ctx, block.look?.labelStyle)}
            headStyle={partCss(ctx, block.look?.bodyStyle)}
          />
        ) : (
          <div className="cp-matchrows">
            {block.pairs.map((p) => {
              const chosen = Object.entries(placement).find(([, z]) => z === p.id)?.[0] ?? '';
              return (
                <label
                  key={p.id}
                  className={`cp-matchrow${submitted ? (chosen === p.id ? ' cp-right' : ' cp-wrong') : ''}`}
                  style={itemCss(ctx, block.look?.answerStyle)}
                >
                  <span>{p.left}</span>
                  <select
                    disabled={locked}
                    value={chosen}
                    onChange={(e) => {
                      const next = Object.fromEntries(
                        Object.entries(placement).filter(([, z]) => z !== p.id),
                      );
                      if (e.target.value) next[e.target.value] = p.id;
                      setPlacement(next);
                    }}
                  >
                    <option value="">Choose…</option>
                    {rights.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.text}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        )
      }
    </QuestionFrame>
  );
}

export function BlankView({ block, ctx }: { block: BlankBlock; ctx: BlockContext }) {
  const answers = blankAnswers(block.text);
  const [values, setValues] = useState<string[]>(
    ctx.answers[block.id]?.selected ?? answers.map(() => ''),
  );
  const marks = answers.map((a, i) => a.includes((values[i] ?? '').trim().toLowerCase()));
  const correct = marks.every(Boolean);
  const parts = block.text.split(BLANK);

  return (
    <QuestionFrame
      block={block}
      ctx={ctx}
      prompt={block.prompt}
      response={values}
      correct={correct}
      ready={values.some((v) => v.trim())}
      onReset={() => setValues(answers.map(() => ''))}
    >
      {({ locked, submitted }) => (
        <p className="cp-text cp-blank" style={partCss(ctx, block.look?.bodyStyle)}>
          {parts.map((part, i) => {
            if (i % 2 === 0) return <span key={i}>{part}</span>;
            const n = (i - 1) / 2;
            return (
              <input
                key={i}
                className={`cp-blankin${submitted ? (marks[n] ? ' cp-right' : ' cp-wrong') : ''}`}
                style={itemCss(ctx, block.look?.answerStyle)}
                aria-label={`Blank ${n + 1}`}
                disabled={locked}
                value={values[n] ?? ''}
                size={Math.max(6, answers[n][0].length + 2)}
                onChange={(e) => setValues((v) => v.map((x, j) => (j === n ? e.target.value : x)))}
              />
            );
          })}
        </p>
      )}
    </QuestionFrame>
  );
}

export function SliderView({ block, ctx }: { block: SliderBlock; ctx: BlockContext }) {
  const saved = ctx.answers[block.id]?.selected[0];
  const [value, setValue] = useState(saved !== undefined ? Number(saved) : block.min);
  const [moved, setMoved] = useState(saved !== undefined);
  const correct = Math.abs(value - block.answer) <= block.tolerance;

  return (
    <QuestionFrame
      block={block}
      ctx={ctx}
      prompt={block.prompt}
      response={[String(value)]}
      correct={correct}
      ready={moved}
      onReset={() => {
        setValue(block.min);
        setMoved(false);
      }}
    >
      {({ locked, submitted }) => (
        <div className="cp-slider">
          <output
            className={`cp-slider-val${submitted ? (correct ? ' cp-right' : ' cp-wrong') : ''}`}
            style={itemCss(ctx, block.look?.answerStyle)}
          >
            {value}
            {block.unit}
          </output>
          <input
            type="range"
            min={block.min}
            max={block.max}
            step={block.step}
            value={value}
            disabled={locked}
            aria-label={stripTags(block.prompt)}
            onChange={(e) => {
              setValue(Number(e.target.value));
              setMoved(true);
            }}
          />
          <div className="cp-slider-ends" style={partCss(ctx, block.look?.labelStyle)}>
            <span>
              {block.min}
              {block.unit}
            </span>
            <span>
              {block.max}
              {block.unit}
            </span>
          </div>
        </div>
      )}
    </QuestionFrame>
  );
}

export function WrittenView({ block, ctx }: { block: WrittenBlock; ctx: BlockContext }) {
  const [text, setText] = useState(ctx.answers[block.id]?.selected[0] ?? '');
  const [sent, setSent] = useState(!!ctx.answers[block.id]);
  const look = block.look ?? {};
  const button = block.submit !== false;
  const locked = ctx.edit || (button && sent);
  const save = () => {
    ctx.answer(block.id, [text], text.trim().length > 0);
    if (block.saveTo) ctx.setVar(block.saveTo, text.trim());
  };
  const margin = (look.buttonMargin ?? BUTTON_MARGIN)
    .map((n) => `calc(${n} * var(--px, 1px))`)
    .join(' ');
  return (
    <div className={`cp-check${look.card === false ? ' cp-bare' : ''}`} style={lookVars(look)}>
      <label
        className="cp-q"
        htmlFor={`w-${block.id}`}
        style={partCss(ctx, block.look?.questionStyle)}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(block.prompt) }}
      />
      {block.length === 'essay' ? (
        <textarea
          id={`w-${block.id}`}
          className="cp-input cp-essay"
          style={itemCss(ctx, block.look?.answerStyle)}
          placeholder={block.placeholder}
          disabled={locked}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={button ? undefined : save}
        />
      ) : (
        <input
          id={`w-${block.id}`}
          className="cp-input"
          style={itemCss(ctx, block.look?.answerStyle)}
          placeholder={block.placeholder}
          disabled={locked}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={button ? undefined : save}
        />
      )}
      {button && !sent && (
        <button
          type="button"
          className="cp-btn cp-btn-solid"
          style={{
            ...partCss(ctx, look.buttonStyle),
            alignSelf: JUSTIFY[look.submitAlign ?? 'left'],
            margin,
          }}
          disabled={!text.trim() || ctx.edit}
          title={text.trim() ? undefined : 'Answer the question first'}
          onClick={() => {
            setSent(true);
            save();
          }}
        >
          {block.submitLabel || 'Submit'}
        </button>
      )}
      {button && sent && block.modelAnswer && (
        <div className="cp-fb cp-fb-ok" style={{ ...partCss(ctx, look.feedbackStyle), margin }}>
          {block.modelAnswer}
        </div>
      )}
    </div>
  );
}

export function LikertView({ block, ctx }: { block: LikertBlock; ctx: BlockContext }) {
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      (ctx.answers[block.id]?.selected ?? []).map((p) => {
        const [row, v] = p.split('=');
        return [row, Number(v)];
      }),
    ),
  );
  const choose = (rowId: string, v: number) => {
    if (ctx.edit) return;
    const next = { ...values, [rowId]: v };
    setValues(next);
    ctx.answer(
      block.id,
      Object.entries(next).map(([r, x]) => `${r}=${x}`),
      block.rows.every((r) => next[r.id] !== undefined),
    );
  };
  return (
    <div
      className={`cp-check${block.look?.card === false ? ' cp-bare' : ''}`}
      style={lookVars(block.look)}
    >
      <p
        className="cp-q"
        style={partCss(ctx, block.look?.questionStyle)}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(block.prompt) }}
      />
      <div className="cp-likert">
        {block.rows.map((r) => (
          <fieldset key={r.id} className="cp-likert-row">
            <legend style={partCss(ctx, block.look?.labelStyle)}>{r.text}</legend>
            <div className="cp-likert-scale">
              {block.scale.map((label, i) => (
                <button
                  key={i}
                  type="button"
                  className={values[r.id] === i ? 'cp-likert-opt cp-on' : 'cp-likert-opt'}
                  style={itemCss(ctx, block.look?.answerStyle)}
                  aria-pressed={values[r.id] === i}
                  onClick={() => choose(r.id, i)}
                >
                  <span className="cp-dot" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
}

export function ResultsView({ block, ctx }: { block: ResultsBlock; ctx: BlockContext }) {
  const r = ctx.results();
  const look = block.look ?? {};
  return (
    <div className={`cp-results ${boxClass(look)}`} style={lookVars(look)}>
      <p className="cp-results-score" style={partCss(ctx, look.questionStyle)}>
        {r.score === null ? 'Complete' : `${r.score}%`}
      </p>
      {r.passMark !== null && (
        <p className="cp-hint" style={partCss(ctx, look.hintStyle)}>
          Pass mark {r.passMark}%
        </p>
      )}
      <p className="cp-text" style={partCss(ctx, look.bodyStyle)}>
        {r.passed ? block.passText : block.failText}
      </p>
      {!r.passed && block.retry && (
        <div
          className="cp-btnrow"
          style={
            look.submitAlign || look.buttonMargin
              ? {
                  alignSelf: 'stretch',
                  justifyContent: JUSTIFY[look.submitAlign ?? 'center'],
                  margin: look.buttonMargin?.map(px).join(' '),
                }
              : undefined
          }
        >
          <button
            type="button"
            className="cp-btn cp-btn-solid"
            style={partCss(ctx, look.buttonStyle)}
            onClick={() => !ctx.edit && ctx.retry()}
          >
            Try again
          </button>
        </div>
      )}
      {block.review && r.review.length > 0 && (
        <ul className="cp-review" style={partCss(ctx, look.labelStyle)}>
          {r.review.map((q) => (
            <li key={q.id} className={q.correct ? 'cp-right' : 'cp-wrong'}>
              <span>{q.correct ? '✓' : '✗'}</span> {q.prompt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
