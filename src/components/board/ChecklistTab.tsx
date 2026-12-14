import { useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import {
  addStep,
  deleteStep,
  reorderSteps,
  tickStep,
  updateStep,
  type JbCard,
  type JbPerson,
  type JbStep,
  type JbStepResult,
  type JbStepWrite,
} from '@/api/jobBoard';
import { errorText, useBoard, useJbMutation } from '@/hooks/useJobBoard';
import { todayIso } from '@/lib/timesheets';
import { firstName, linkSource, peopleById, pickable, shortDate } from '@/lib/jobBoard';
import { cn } from '@/lib/utils';
import { Face, GhostButton } from './bits';
import { StepPrompt, type PendingPrompt } from './StepPrompt';
import { AddFromTemplateDialog, SaveTemplateDialog } from './TemplateDialogs';

const VISIBLE = 12;

export function ChecklistTab({ card }: { card: JbCard }) {
  const board = useBoard().data;
  const people = board?.people ?? [];
  const byId = peopleById(people);
  const [showDone, setShowDone] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [prompt, setPrompt] = useState<PendingPrompt | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'add' | 'save' | null>(null);

  const afterChange = (ticked: boolean) => (r: JbStepResult) => {
    if (r.shift || r.move) setPrompt({ cardId: card.id, result: r, ticked });
  };
  const tick = useJbMutation(({ id, done }: { id: string; done: boolean }) => tickStep(id, done));
  const update = useJbMutation(({ id, body }: { id: string; body: JbStepWrite }) => updateStep(id, body));
  const add = useJbMutation((text: string) => addStep(card.id, { text, personId: null, dueDate: null }));
  const remove = useJbMutation((id: string) => deleteStep(id));
  const reorder = useJbMutation((ids: string[]) => reorderSteps(card.id, ids));
  const error = tick.error ?? update.error ?? add.error ?? remove.error ?? reorder.error;

  const steps = [...card.steps].sort((a, b) => a.sortOrder - b.sortOrder);
  const done = steps.filter((s) => s.doneAt).length;
  const listed = showDone ? steps : steps.filter((s) => !s.doneAt);
  const shown = showAll ? listed : listed.slice(0, VISIBLE);
  const hidden = listed.slice(shown.length);
  const lastHiddenDue = hidden.map((s) => s.dueDate).filter((d): d is string => !!d).sort().pop();
  const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const today = todayIso();

  const save = (step: JbStep, patch: Partial<JbStepWrite>) => {
    const body: JbStepWrite = { text: step.text, personId: step.personId, dueDate: step.dueDate, ...patch };
    update.mutate({ id: step.id, body }, { onSuccess: afterChange(false) });
  };

  const submitNew = () => {
    const text = newText.trim();
    if (!text) return;
    add.mutate(text, { onSuccess: () => setNewText('') });
  };

  const dropOn = (target: JbStep) => {
    if (!dragId || dragId === target.id) return setDragId(null);
    const ids = steps.map((s) => s.id).filter((id) => id !== dragId);
    ids.splice(ids.indexOf(target.id), 0, dragId);
    reorder.mutate(ids);
    setDragId(null);
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-[12px] border border-[#e7e6eb] bg-white px-[18px] py-4">
      <div className="mb-3 flex flex-none items-center gap-2.5">
        <h3 className="text-[15px] font-semibold text-[#1f2020]">
          Checklist {done}/{steps.length}
        </h3>
        {card.job && card.showOnSchedule && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#6a6b6d]">
            <RefreshCw className="h-[13px] w-[13px]" />
            Synced with Justin
          </span>
        )}
        <GhostButton className="ml-auto" onClick={() => setDialog('add')}>
          Add from template
        </GhostButton>
      </div>
      <div className="mb-2 h-1.5 flex-none overflow-hidden rounded-full bg-[#ecebf0]">
        <i className="block h-full bg-ph-purple" style={{ width: `${pct}%` }} />
      </div>
      {done > 0 && (
        <button
          type="button"
          onClick={() => setShowDone((s) => !s)}
          className="flex-none self-start px-1.5 pb-1.5 pt-1 text-[13px] text-[#1f8a55]"
        >
          ✓ {done} done <b className="font-medium text-[#6a6b6d]">- {showDone ? 'hide' : 'show'}</b>
        </button>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {steps.length === 0 && !adding && <p className="px-1 py-2 text-[13px] text-[#6a6b6d]">No steps yet.</p>}
        {shown.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            today={today}
            person={step.personId ? byId.get(step.personId) : undefined}
            people={pickable(people)}
            dragging={dragId === step.id}
            onDragStart={() => setDragId(step.id)}
            onDrop={() => dropOn(step)}
            onTick={(d) => tick.mutate({ id: step.id, done: d }, { onSuccess: afterChange(true) })}
            onSave={(patch) => save(step, patch)}
            onDelete={() => remove.mutate(step.id)}
          />
        ))}
        {adding && (
          <div className="flex items-center gap-2.5 border-b border-[#e7e6eb] px-1 py-1.5">
            <span className="h-5 w-5 shrink-0 rounded-[5px] border-2 border-[#e2e1e6]" />
            <input
              autoFocus
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitNew();
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setAdding(false);
                }
              }}
              onBlur={() => {
                if (!newText.trim()) setAdding(false);
              }}
              placeholder="What needs doing? Press Enter to add."
              className="min-w-0 flex-1 rounded-[6px] border border-ph-purple px-2 py-1 text-sm text-[#1f2020] outline-none"
            />
          </div>
        )}
        <div className="flex gap-[18px] px-1.5 pt-2.5 text-[13px] font-medium text-ph-purple">
          {hidden.length > 0 && (
            <button type="button" onClick={() => setShowAll(true)}>
              Show {hidden.length} more {hidden.length === 1 ? 'step' : 'steps'}
              {lastHiddenDue && <span className="font-normal text-[#6a6b6d]"> (to {shortDate(lastHiddenDue)})</span>}
            </button>
          )}
          {showAll && listed.length > VISIBLE && (
            <button type="button" onClick={() => setShowAll(false)}>
              Show fewer steps
            </button>
          )}
          <button type="button" onClick={() => setAdding(true)}>
            + Add a step
          </button>
          {steps.length > 0 && (
            <button type="button" onClick={() => setDialog('save')}>
              Save as a template
            </button>
          )}
        </div>
        {error && <p className="mt-2 px-1.5 text-[13px] text-[#a32117]">{errorText(error)}</p>}
      </div>
      {prompt && <StepPrompt prompt={prompt} onClose={() => setPrompt(null)} />}
      {dialog === 'add' && <AddFromTemplateDialog cardId={card.id} onClose={() => setDialog(null)} />}
      {dialog === 'save' && <SaveTemplateDialog cardId={card.id} steps={steps} onClose={() => setDialog(null)} />}
    </section>
  );
}

function StepRow({
  step,
  today,
  person,
  people,
  dragging,
  onDragStart,
  onDrop,
  onTick,
  onSave,
  onDelete,
}: {
  step: JbStep;
  today: string;
  person: JbPerson | undefined;
  people: JbPerson[];
  dragging: boolean;
  onDragStart: () => void;
  onDrop: () => void;
  onTick: (done: boolean) => void;
  onSave: (patch: Partial<JbStepWrite>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(step.text);
  const [picking, setPicking] = useState(false);
  const isDone = !!step.doneAt;
  const isToday = !isDone && step.dueDate === today;
  const isLate = !isDone && !!step.dueDate && step.dueDate < today;

  const finish = () => {
    setEditing(false);
    const t = text.trim();
    if (t && t !== step.text) onSave({ text: t });
    else setText(step.text);
  };

  return (
    <div
      draggable={!editing}
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className={cn(
        'group relative flex items-center gap-2.5 border-b border-[#e7e6eb] px-1 py-1.5',
        isToday && 'bg-[#fff9ec]',
        dragging && 'opacity-40',
      )}
    >
      <input
        type="checkbox"
        checked={isDone}
        onChange={(e) => onTick(e.target.checked)}
        aria-label={`Tick ${step.text}`}
        className="h-5 w-5 shrink-0 cursor-pointer rounded-[5px] accent-ph-purple"
      />
      {editing ? (
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') finish();
            if (e.key === 'Escape') {
              e.stopPropagation();
              setText(step.text);
              setEditing(false);
            }
          }}
          className="min-w-0 flex-1 rounded-[6px] border border-ph-purple px-2 py-0.5 text-sm text-[#1f2020] outline-none"
        />
      ) : (
        <span
          onClick={() => {
            setText(step.text);
            setEditing(true);
          }}
          className={cn(
            'flex-1 cursor-text text-sm [overflow-wrap:anywhere]',
            isDone ? 'text-[#8a8b8d] line-through' : 'text-[#1f2020]',
          )}
        >
          <StepText text={step.text} />
        </span>
      )}
      <button
        type="button"
        aria-label="Delete step"
        onClick={onDelete}
        className="invisible rounded p-0.5 text-[#8a8b8d] hover:text-[#a32117] group-hover:visible"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      <div className="relative">
        <button
          type="button"
          onClick={() => setPicking((p) => !p)}
          className="inline-flex items-center gap-1.5 text-xs text-[#4a4b4d] hover:text-ph-purple"
        >
          {step.personId ? (
            <>
              <Face person={person} />
              {person ? firstName(person.name) : 'Former staff'}
            </>
          ) : (
            <span className="text-[#8a8b8d]">+ person</span>
          )}
        </button>
        {picking && (
          <PersonMenu
            people={people}
            current={step.personId}
            onPick={(id) => {
              setPicking(false);
              if (id !== step.personId) onSave({ personId: id });
            }}
            onClose={() => setPicking(false)}
          />
        )}
      </div>
      <label
        className={cn(
          'relative inline-flex h-[26px] min-w-[70px] cursor-pointer items-center justify-center rounded-[6px] border px-2 text-xs font-medium',
          isToday
            ? 'border-[#f2b632] bg-[#fff1cc] text-[#7a4b00]'
            : isLate
              ? 'border-[#f3c6c0] bg-[#fbe4e1] text-[#a32117]'
              : 'border-[#e7e6eb] text-[#2f3030]',
        )}
      >
        {step.dueDate ? (isToday ? 'Today' : shortDate(step.dueDate)) : <span className="text-[#8a8b8d]">+ date</span>}
        <input
          type="date"
          aria-label={`Due date for ${step.text}`}
          value={step.dueDate ?? ''}
          onChange={(e) => onSave({ dueDate: e.target.value || null })}
          onClick={(e) => (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.()}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}

function PersonMenu({
  people,
  current,
  onPick,
  onClose,
}: {
  people: JbPerson[];
  current: string | null;
  onPick: (id: string | null) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const matches = people.filter((p) => p.name.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 8);
  return (
    <div className="absolute right-0 top-full z-20 mt-1 w-60 overflow-hidden rounded-[10px] border border-[#e7e6eb] bg-white shadow-lg">
      <label className="flex items-center gap-2 border-b border-[#e7e6eb] px-2.5 py-2 text-[#8a8b8d]">
        <Search className="h-3.5 w-3.5" />
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              onClose();
            }
          }}
          onBlur={() => setTimeout(onClose, 150)}
          placeholder="Find a person"
          className="min-w-0 flex-1 bg-transparent text-sm text-[#1f2020] outline-none"
        />
      </label>
      {current && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(null)}
          className="block w-full px-2.5 py-2 text-left text-[13px] text-[#6a6b6d] hover:bg-[#f7f3fa]"
        >
          No one
        </button>
      )}
      {matches.map((p) => (
        <button
          key={p.id}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(p.id)}
          className={cn(
            'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-sm text-[#1f2020] hover:bg-[#f7f3fa]',
            p.id === current && 'font-semibold',
          )}
        >
          <Face person={p} />
          {p.name}
        </button>
      ))}
    </div>
  );
}

function StepText({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>()]+)/).map((part, i) =>
    i % 2 === 1 ? (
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
      part
    ),
  );
}
