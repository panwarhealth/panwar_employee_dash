import type { DragEvent, KeyboardEvent } from 'react';
import { CheckSquare, Copy, MessageSquare } from 'lucide-react';
import { LOOK, type JbList, type JbLook, type JbPerson, type JbTile } from '@/api/jobBoard';
import { DUE_TONE, alsoLabel, clientColour, clientName, dueKind, shortDate } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { ClientTile, Faces, PrivateLabel } from './bits';

export interface TileProps {
  tile: JbTile;
  look: JbLook;
  inList: string | null;
  lists: Map<string, JbList>;
  people: Map<string, JbPerson>;
  tags?: string[];
  highlight?: string;
  onOpen: () => void;
  onDragStart?: (e: DragEvent) => void;
  onDragOver?: (e: DragEvent) => void;
}

function alsoText(tile: JbTile, inList: string | null, lists: Map<string, JbList>) {
  if (inList === null) return null;
  const mirror = tile.listId !== inList;
  const others = mirror ? [tile.listId] : tile.mirrorListIds;
  const labels = others.map((id) => lists.get(id)).filter((l): l is JbList => !!l).map(alsoLabel);
  if (labels.length === 0) return null;
  return `${mirror ? 'Mirror · ' : ''}${labels.join(', ')}`;
}

function TagChips({ tags, highlight }: { tags: string[]; highlight?: string }) {
  if (tags.length === 0) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {tags.map((t) => {
        const hi = highlight !== undefined && t.toLowerCase() === highlight.toLowerCase();
        return (
          <span
            key={t}
            className={cn(
              'rounded-full border px-2 text-xs font-semibold',
              hi ? 'border-ph-purple bg-[#f3ecf8] text-ph-purple' : 'border-transparent bg-[#f1f0f4] text-[#4a4b4d]',
            )}
          >
            {t}
          </span>
        );
      })}
    </span>
  );
}

function ArchivedLabel() {
  return (
    <span className="rounded-full bg-[#f1f0f4] px-2 py-0.5 text-[11px] font-semibold text-[#4a4b4d]">Archived</span>
  );
}

export function CardTile(props: TileProps) {
  return props.look === LOOK.Quiet ? <QuietTile {...props} /> : <ColourTile {...props} />;
}

function shell(props: TileProps) {
  const draggable = !!props.onDragStart && props.tile.listId === props.inList;
  return {
    role: 'button' as const,
    tabIndex: 0,
    draggable,
    onClick: props.onOpen,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter') props.onOpen();
    },
    onDragStart: draggable ? props.onDragStart : undefined,
    onDragOver: props.onDragOver,
  };
}

function ColourTile(props: TileProps) {
  const { tile, people } = props;
  const also = alsoText(tile, props.inList, props.lists);
  const colour = clientColour(tile.client);
  const kind = tile.nextDue ? dueKind(tile.nextDue) : null;
  const tone = kind ? DUE_TONE[kind] : null;
  const faces = tile.personIds.map((id) => people.get(id));
  const hasMeta =
    tile.stepsTotal > 0 || !!tile.nextDue || tile.commentCount > 0 || faces.length > 0 || tile.isPrivate || tile.archived;

  return (
    <div
      {...shell(props)}
      className="flex cursor-pointer gap-[10px] rounded-[6px] bg-white px-[10px] py-2 text-[#2a1735] shadow-[0_1px_0_rgba(43,44,44,0.12)] outline-none hover:shadow-[0_6px_14px_rgba(60,30,90,0.22)] hover:outline hover:outline-2 hover:outline-[#8d45ad] transition-[transform,box-shadow] duration-150 hover:-translate-y-[2px] focus-visible:ring-2 focus-visible:ring-ph-purple"
    >
      <ClientTile client={tile.client} size={42} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[13px] font-semibold uppercase tracking-[0.05em]" style={{ color: colour }}>
          {clientName(tile.client)}
          {also && <span className="font-medium normal-case tracking-normal text-[#7a5e8a]"> · {also}</span>}
        </span>
        <span className="text-[12.5px] font-medium leading-[1.45] tracking-[0.01em]">
          {tile.code && <span className="text-[#7a5e8a]">{tile.code} | </span>}
          {tile.title}
        </span>
        {props.tags && <TagChips tags={props.tags} highlight={props.highlight} />}
        {hasMeta && (
          <span className="mt-1 flex items-center justify-between gap-2">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7a5e8a]">
              {tile.stepsTotal > 0 && (
                <span>
                  ✓ {tile.stepsDone}/{tile.stepsTotal}
                </span>
              )}
              {tile.nextDue && tone && (
                <span
                  className="rounded-[4px] border px-[7px] py-px font-medium"
                  style={{ background: tone.bg, color: tone.ink, borderColor: tone.border }}
                >
                  {tone.word ? `${tone.word} ${shortDate(tile.nextDue)}` : shortDate(tile.nextDue)}
                </span>
              )}
              {tile.commentCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  {tile.commentCount}
                </span>
              )}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {tile.isPrivate && <PrivateLabel />}
              {tile.archived && <ArchivedLabel />}
              <Faces people={faces} />
            </span>
          </span>
        )}
      </span>
    </div>
  );
}

function QuietTile(props: TileProps) {
  const { tile, people } = props;
  const also = alsoText(tile, props.inList, props.lists);
  const kind = tile.nextDue ? dueKind(tile.nextDue) : null;
  const tone = kind ? DUE_TONE[kind] : null;
  const faces = tile.personIds.map((id) => people.get(id));
  const hasMeta =
    tile.stepsTotal > 0 ||
    tile.commentCount > 0 ||
    (!!tile.nextDue && kind === 'ok') ||
    !!also ||
    tile.isPrivate ||
    tile.archived ||
    faces.length > 0;

  return (
    <div
      {...shell(props)}
      className="flex cursor-pointer flex-col gap-1 rounded-[6px] bg-white px-[10px] py-2 text-[#1f2020] shadow-[0_1px_2px_rgba(0,0,0,0.06)] outline-none hover:shadow-[0_2px_8px_rgba(0,0,0,0.1)] hover:outline hover:outline-2 hover:outline-[#6a6b6d] transition-[transform,box-shadow] duration-150 hover:-translate-y-[2px] focus-visible:ring-2 focus-visible:ring-ph-purple"
    >
      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#6a6b6d]">
        <span className="h-2 w-2 rounded-full" style={{ background: clientColour(tile.client) }} />
        <span className="flex-1">{clientName(tile.client)}</span>
        {tile.nextDue && tone && kind !== 'ok' && (
          <span
            className="inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-xs font-medium"
            style={{ background: tone.bg, color: tone.ink }}
          >
            {kind === 'late' ? `Late ${shortDate(tile.nextDue)}` : shortDate(tile.nextDue)}
          </span>
        )}
      </span>
      <span className="text-sm font-semibold leading-[1.3]">
        {tile.code && <span className="text-[#7a7b7d]">{tile.code} </span>}
        {tile.title}
      </span>
      {props.tags && <TagChips tags={props.tags} highlight={props.highlight} />}
      {hasMeta && (
        <span className="flex items-center justify-between gap-2.5 text-xs text-[#6a6b6d]">
          <span className="flex flex-wrap items-center gap-2.5">
            {tile.stepsTotal > 0 && (
              <span className="inline-flex items-center gap-1">
                <CheckSquare className="h-[13px] w-[13px]" />
                {tile.stepsDone}/{tile.stepsTotal}
              </span>
            )}
            {tile.commentCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-[13px] w-[13px]" />
                {tile.commentCount}
              </span>
            )}
            {tile.nextDue && kind === 'ok' && <span>{shortDate(tile.nextDue)}</span>}
            {also && (
              <span className="inline-flex items-center gap-[3px] text-[11px] font-semibold text-[#7a7b7d]">
                <Copy className="h-3 w-3" />
                {also}
              </span>
            )}
            {tile.isPrivate && <PrivateLabel />}
            {tile.archived && <ArchivedLabel />}
          </span>
          <Faces people={faces} size={20} />
        </span>
      )}
    </div>
  );
}
