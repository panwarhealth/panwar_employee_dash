import { useState } from 'react';
import type {
  AccordionBlock,
  FlipBlock,
  HotspotBlock,
  PathwayBlock,
  TabsBlock,
} from './doc';
import type { BlockContext } from './context';
import { sanitizeHtml } from './sanitize';
import { boxClass, itemCss, lookVars, partCss } from './looks';
import type { CSSProperties } from 'react';

const Html = ({
  html,
  className = 'cp-text',
  style,
}: {
  html: string;
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    className={className}
    style={style}
    dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
  />
);

export function AccordionView({ block, ctx }: { block: AccordionBlock; ctx: BlockContext }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={`cp-acc ${boxClass(block.look)}`} style={lookVars(block.look)}>
      {block.items.map((p) => (
        <div key={p.id} className={open === p.id ? 'cp-acc-item cp-acc-open' : 'cp-acc-item'}>
          <button
            type="button"
            className="cp-acc-head"
            style={itemCss(ctx, block.look?.answerStyle)}
            aria-expanded={open === p.id}
            onClick={() => setOpen((o) => (o === p.id ? null : p.id))}
          >
            <span>{p.title}</span>
            <span className="cp-acc-sign">{open === p.id ? '−' : '+'}</span>
          </button>
          {open === p.id && (
            <Html
              html={p.html}
              className="cp-text cp-acc-body"
              style={partCss(ctx, block.look?.bodyStyle)}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export function TabsView({ block, ctx }: { block: TabsBlock; ctx: BlockContext }) {
  const [on, setOn] = useState(block.items[0]?.id);
  const current = block.items.find((p) => p.id === on) ?? block.items[0];
  return (
    <div className={`cp-tabs ${boxClass(block.look)}`} style={lookVars(block.look)}>
      <div className="cp-tabbar" role="tablist">
        {block.items.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === current?.id}
            className={p.id === current?.id ? 'cp-tab cp-tab-on' : 'cp-tab'}
            style={itemCss(ctx, block.look?.answerStyle)}
            onClick={() => setOn(p.id)}
          >
            {p.title}
          </button>
        ))}
      </div>
      {current && (
        <Html
          html={current.html}
          className="cp-text cp-tabbody"
          style={partCss(ctx, block.look?.bodyStyle)}
        />
      )}
    </div>
  );
}

export function FlipView({ block, ctx }: { block: FlipBlock; ctx: BlockContext }) {
  const [flipped, setFlipped] = useState<string[]>([]);
  return (
    <div className={`cp-flips ${boxClass(block.look)}`} style={lookVars(block.look)}>
      {block.cards.map((c) => {
        const on = flipped.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            className={on ? 'cp-flip cp-flipped' : 'cp-flip'}
            aria-pressed={on}
            onClick={() => setFlipped((f) => (on ? f.filter((x) => x !== c.id) : [...f, c.id]))}
          >
            <span className="cp-flip-inner">
              <span
                className="cp-flip-face cp-flip-front"
                style={itemCss(ctx, block.look?.answerStyle)}
              >
                {c.frontSrc && <img src={c.frontSrc} alt="" />}
                <span>{c.front}</span>
              </span>
              <span
                className="cp-flip-face cp-flip-back"
                style={partCss(ctx, block.look?.bodyStyle)}
              >
                {c.back}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function HotspotView({ block, ctx }: { block: HotspotBlock; ctx: BlockContext }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!block.src) return <div className="cp-empty">Image hotspots</div>;
  const spot = block.spots.find((s) => s.id === open);
  return (
    <div className="cp-hotspots" style={lookVars(block.look)}>
      <img src={block.src} alt={block.alt} />
      {block.spots.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className={open === s.id ? 'cp-pin cp-pin-on' : 'cp-pin'}
          style={{ ...itemCss(ctx, block.look?.answerStyle), left: `${s.x}%`, top: `${s.y}%` }}
          aria-label={s.title}
          onClick={() => !ctx.edit && setOpen((o) => (o === s.id ? null : s.id))}
        >
          {i + 1}
        </button>
      ))}
      {spot && (
        <div className="cp-pinpop" role="dialog" aria-label={spot.title}>
          <button
            type="button"
            className="cp-layer-x"
            onClick={() => setOpen(null)}
            aria-label="Close"
          >
            ×
          </button>
          <p className="cp-q" style={partCss(ctx, block.look?.questionStyle)}>
            {spot.title}
          </p>
          <Html html={spot.html} style={partCss(ctx, block.look?.bodyStyle)} />
        </div>
      )}
    </div>
  );
}

export function PathwayView({ block, ctx }: { block: PathwayBlock; ctx: BlockContext }) {
  return (
    <div
      className={`cp-check${block.look?.card === false ? ' cp-bare' : ''}${block.look?.answers === 'buttons' ? ' cp-pills' : ''}`}
      style={lookVars(block.look)}
    >
      <p
        className="cp-q"
        style={partCss(ctx, block.look?.questionStyle)}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(block.prompt) }}
      />
      <div className="cp-opts">
        {block.choices.map((c) => (
          <button
            key={c.id}
            type="button"
            className="cp-opt"
            style={itemCss(ctx, block.look?.answerStyle)}
            onClick={() => !ctx.edit && c.pageId && ctx.act({ kind: 'page', pageId: c.pageId })}
          >
            <span>{c.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
