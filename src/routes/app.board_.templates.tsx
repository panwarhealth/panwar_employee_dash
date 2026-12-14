import { useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { X } from 'lucide-react';
import {
  createTemplate,
  deleteTemplate,
  LOOK,
  updateTemplate,
  type JbTemplate,
  type JbTemplateWrite,
} from '@/api/jobBoard';
import { errorText, useBoard, useJbMutation, useTemplates } from '@/hooks/useJobBoard';
import { BoardHeader } from '@/components/board/BoardHeader';
import { firstName, stepsWord, workingDaysWord } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/app/board_/templates')({
  component: TemplatesPage,
});

type Draft = { id: string | null; name: string; savedBy: string | null; steps: { key: string; text: string; gapDays: number }[] };

let keySeed = 0;
const newKey = () => `s${++keySeed}`;

const toDraft = (t: JbTemplate): Draft => ({
  id: t.id,
  name: t.name,
  savedBy: t.savedBy,
  steps: t.steps.map((s) => ({ key: newKey(), text: s.text, gapDays: s.gapDays })),
});

const blank = (): Draft => ({ id: null, name: '', savedBy: null, steps: [{ key: newKey(), text: '', gapDays: 0 }] });

function TemplatesPage() {
  const navigate = useNavigate();
  const board = useBoard();
  const templates = useTemplates();
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);

  const list = templates.data ?? [];
  const current = draft ?? (list[0] ? toDraft(list[0]) : null);
  const term = search.trim().toLowerCase();
  const shown = list.filter((t) => t.name.toLowerCase().includes(term));

  return (
    <div className="-m-4 min-h-[calc(100%+2rem)] bg-[#f4f3f7] text-sm text-[#454646] md:-m-6 md:min-h-[calc(100%+3rem)]">
      <BoardHeader
        look={LOOK.Colour}
        me={false}
        onMe={(me) => void navigate({ to: '/app/board', search: me ? { view: 'me' } : {} })}
        searchText=""
        onSearchText={(q) => void navigate({ to: '/app/board', search: { q } })}
        isAdmin={board.data?.isAdmin ?? false}
      />
      <div className="px-7 pb-10">
        <div className="mb-3.5 flex items-center gap-2.5">
          <h1 className="text-xl font-semibold text-[#1f2020]">Checklist templates</h1>
          <span className="flex-1" />
          {board.data?.isAdmin && (
            <button type="button" onClick={() => setDraft(blank())} className="rounded-full bg-ph-purple px-5 py-2 text-sm font-medium text-white">
              New template
            </button>
          )}
        </div>
        {board.data && !board.data.isAdmin && <p className="text-[#6a6b6d]">Only job board admins can edit templates.</p>}
        {templates.error && <p className="text-[#a32117]">{errorText(templates.error)}</p>}
        {board.data?.isAdmin && (
          <div className="flex items-start gap-5">
            <div className="w-[320px] flex-none rounded-[12px] border border-[#e7e6eb] bg-white p-3">
              <input
                type="search"
                placeholder="Search templates"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mb-2 h-9 w-full rounded-full border border-[#e7e6eb] px-3.5 outline-none focus:border-ph-purple"
              />
              {templates.data && shown.length === 0 && <p className="px-3 py-2 text-[#6a6b6d]">No templates yet.</p>}
              {shown.map((t) => {
                const on = t.id === current?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDraft(toDraft(t))}
                    className={cn('mb-1 block w-full rounded-[8px] px-3 py-2.5 text-left', on ? 'bg-[#efe6f5]' : 'hover:bg-[#f7f3fa]')}
                  >
                    <span className={cn('block text-sm font-medium', on ? 'text-ph-purple' : 'text-[#1f2020]')}>{t.name}</span>
                    <span className="block text-xs text-[#6a6b6d]">
                      {stepsWord(t.steps.length)}{t.savedBy ? ` · saved by ${firstName(t.savedBy)}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            {current && (
              <Editor
                key={current.id ?? 'new'}
                start={current}
                onSaved={(t) => setDraft(toDraft(t))}
                onDeleted={() => setDraft(null)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Editor({ start, onSaved, onDeleted }: { start: Draft; onSaved: (t: JbTemplate) => void; onDeleted: () => void }) {
  const [draft, setDraft] = useState(start);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const save = useJbMutation((body: JbTemplateWrite) => (draft.id ? updateTemplate(draft.id, body) : createTemplate(body)));
  const remove = useJbMutation((id: string) => deleteTemplate(id));
  const error = save.error ?? remove.error;

  const total = draft.steps.slice(1).reduce((sum, s) => sum + s.gapDays, 0);
  const setSteps = (steps: Draft['steps']) => setDraft((d) => ({ ...d, steps }));
  const patch = (key: string, change: Partial<Draft['steps'][number]>) =>
    setSteps(draft.steps.map((s) => (s.key === key ? { ...s, ...change } : s)));

  const dropOn = (key: string) => {
    if (!dragKey || dragKey === key) return setDragKey(null);
    const moving = draft.steps.find((s) => s.key === dragKey)!;
    const rest = draft.steps.filter((s) => s.key !== dragKey);
    rest.splice(
      rest.findIndex((s) => s.key === key),
      0,
      moving,
    );
    setSteps(rest);
    setDragKey(null);
  };

  const input = 'h-9 rounded-[8px] border border-[#e7e6eb] bg-white px-2.5 text-sm text-[#1f2020] outline-none focus:border-ph-purple';

  return (
    <div className="min-w-0 max-w-[760px] flex-1 rounded-[12px] border border-[#e7e6eb] bg-white">
      <div className="border-b border-[#e7e6eb] px-[22px] py-[18px]">
        <label className="mb-1 block text-[13px] text-[#6a6b6d]">Template name</label>
        <input
          autoFocus={!draft.id}
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          className={cn(input, 'h-10 w-full text-[15px]')}
        />
        <p className="mt-2 text-[13px] text-[#6a6b6d]">
          {stepsWord(draft.steps.length)} over {workingDaysWord(total)}.{draft.savedBy ? ` Saved by ${firstName(draft.savedBy)}.` : ''}
        </p>
      </div>
      <div className="px-[22px] py-2.5">
        <div className="flex gap-2.5 py-1.5 text-xs text-[#6a6b6d]">
          <span className="w-[18px]" />
          <span className="flex-1">Step</span>
          <span className="w-[150px]">Working days after the step before</span>
          <span className="w-7" />
        </div>
        {draft.steps.map((s, i) => (
          <div
            key={s.key}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => dropOn(s.key)}
            className={cn('flex items-center gap-2.5 py-[5px]', dragKey === s.key && 'opacity-40')}
          >
            <span
              draggable
              onDragStart={() => setDragKey(s.key)}
              onDragEnd={() => setDragKey(null)}
              aria-label="Drag to reorder"
              className="w-[18px] cursor-grab text-center text-base text-[#b9b8bd]"
            >
              ⋮⋮
            </span>
            <input value={s.text} onChange={(e) => patch(s.key, { text: e.target.value })} aria-label={`Step ${i + 1}`} className={cn(input, 'min-w-0 flex-1')} />
            {i === 0 ? (
              <span className="w-[150px] text-[13px] text-[#6a6b6d]">Start date</span>
            ) : (
              <span className="flex w-[150px] items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={s.gapDays}
                  aria-label={`Working days before step ${i + 1}`}
                  onChange={(e) => patch(s.key, { gapDays: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                  className={cn(input, 'w-16')}
                />
                <span className="text-[13px] text-[#6a6b6d]">{s.gapDays === 1 ? 'day' : 'days'}</span>
              </span>
            )}
            <button
              type="button"
              aria-label={`Remove ${s.text || 'step'}`}
              onClick={() => setSteps(draft.steps.filter((x) => x.key !== s.key))}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#8a8b8d] hover:text-[#a32117]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setSteps([...draft.steps, { key: newKey(), text: '', gapDays: 1 }])}
          className="mt-2 px-7 py-1.5 text-sm text-ph-purple"
        >
          + Add a step
        </button>
      </div>
      {error && <p className="px-[22px] pb-2 text-[13px] text-[#a32117]">{errorText(error)}</p>}
      <div className="flex items-center gap-2 border-t border-[#e7e6eb] px-[22px] py-3.5">
        {draft.id &&
          (confirming ? (
            <span className="flex items-center gap-3 text-sm">
              Delete this template?
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate(draft.id!, { onSuccess: onDeleted })}
                className="font-medium text-[#a32117]"
              >
                Delete
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-[#6a6b6d]">
                Keep
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="text-sm text-[#a32117]">
              Delete template
            </button>
          ))}
        <span className="flex-1" />
        <span className="text-[13px] text-[#6a6b6d]">Changes only affect cards that add it from now on.</span>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() =>
            save.mutate(
              { name: draft.name, steps: draft.steps.map((s, i) => ({ text: s.text, gapDays: i === 0 ? 0 : s.gapDays })) },
              { onSuccess: onSaved },
            )
          }
          className="rounded-full bg-ph-purple px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </div>
  );
}
