import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, CheckSquare, ChevronRight, X } from 'lucide-react';
import { applyTemplate, saveTemplateFromCard, type JbStep, type JbTemplate } from '@/api/jobBoard';
import { errorText, useBoard, useJbMutation, useTemplates } from '@/hooks/useJobBoard';
import { dayDate, daysWord, firstName, stepGaps, stepsWord, templateDates, workingDaysWord } from '@/lib/jobBoard';
import { todayIso } from '@/lib/timesheets';
import { GhostButton } from './bits';

const total = (t: JbTemplate) => t.steps.reduce((sum, s) => sum + s.gapDays, 0);

function Dialog({ title, onClose, children, foot }: { title: string; onClose: () => void; children: ReactNode; foot: ReactNode }) {
  return createPortal(
    <div
      data-jb-prompt
      className="fixed inset-0 z-[60] flex items-start justify-center bg-[rgba(31,24,38,0.42)] p-6 pt-[60px]"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[calc(100vh-120px)] w-[600px] max-w-full flex-col overflow-hidden rounded-[14px] bg-white shadow-2xl">
        <div className="flex flex-none items-center justify-between border-b border-[#e7e6eb] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#1f2020]">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-[#6a6b6d] hover:text-[#1f2020]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto px-6 py-[18px] text-sm text-[#2f3030]">{children}</div>
        <div className="flex flex-none items-center justify-end gap-2 border-t border-[#e7e6eb] px-6 py-3.5">{foot}</div>
      </div>
    </div>,
    document.body,
  );
}

function StepLine({ text, right }: { text: string; right: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-[#e7e6eb] py-2">
      <span className="h-4 w-4 shrink-0 rounded-[4px] border-2 border-[#b9b8bd]" />
      <span className="min-w-0 flex-1">{text}</span>
      <span className="whitespace-nowrap text-[13px] text-[#4a4b4d]">{right}</span>
    </div>
  );
}

const primary = 'rounded-full bg-ph-purple px-5 py-2 text-sm font-medium text-white disabled:opacity-50';

export function AddFromTemplateDialog({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const templates = useTemplates();
  const holidays = new Set(useBoard().data?.holidays ?? []);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<JbTemplate | null>(null);
  const [start, setStart] = useState(todayIso());
  const apply = useJbMutation(({ templateId, startDate }: { templateId: string; startDate: string }) => applyTemplate(cardId, templateId, startDate));

  if (!picked) {
    const term = search.trim().toLowerCase();
    const list = (templates.data ?? []).filter((t) => t.name.toLowerCase().includes(term));
    return (
      <Dialog title="Add steps from a template" onClose={onClose} foot={<GhostButton onClick={onClose}>Cancel</GhostButton>}>
        <input
          type="search"
          autoFocus
          placeholder="Search templates"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-3 h-[38px] w-full rounded-full border border-[#e7e6eb] px-4 outline-none focus:border-ph-purple"
        />
        {templates.isLoading && <p className="text-[#6a6b6d]">Loading templates…</p>}
        {templates.error && <p className="text-[#a32117]">{errorText(templates.error)}</p>}
        {templates.data && list.length === 0 && <p className="text-[#6a6b6d]">No templates found.</p>}
        {list.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setPicked(t)}
            className="mb-2 flex w-full items-center gap-3 rounded-[10px] border border-[#e7e6eb] bg-white px-3.5 py-3 text-left hover:border-ph-purple"
          >
            <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[8px] bg-[#efe6f5] text-ph-purple">
              <CheckSquare className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-[#1f2020]">{t.name}</span>
              <span className="block text-[13px] text-[#6a6b6d]">
                {stepsWord(t.steps.length)} over {workingDaysWord(total(t))}{t.savedBy ? ` · saved by ${firstName(t.savedBy)}` : ''}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#4a4b4d]" />
          </button>
        ))}
      </Dialog>
    );
  }

  const dates = templateDates(
    start,
    picked.steps.map((s) => s.gapDays),
    holidays,
  );
  return (
    <Dialog
      title={picked.name}
      onClose={onClose}
      foot={
        <>
          <GhostButton onClick={() => setPicked(null)}>Back</GhostButton>
          <button
            type="button"
            disabled={apply.isPending || !start}
            onClick={() => apply.mutate({ templateId: picked.id, startDate: start }, { onSuccess: onClose })}
            className={primary}
          >
            Add {stepsWord(picked.steps.length)}
          </button>
        </>
      }
    >
      <label className="mb-1.5 block text-[15px] font-medium text-[#1f2020]">When does the first step start?</label>
      <label className="relative mb-1.5 inline-flex h-10 cursor-pointer items-center gap-2 rounded-[8px] border border-[#e7e6eb] px-3">
        <CalendarDays className="h-3.5 w-3.5" />
        {start ? dayDate(start) : 'Pick a date'}
        <input
          type="date"
          aria-label="Start date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          onClick={(e) => (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.()}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <p className="mb-3.5 text-[13px] text-[#6a6b6d]">
        Due dates are set from the template.
      </p>
      {picked.steps.map((s, i) => (
        <StepLine key={s.id} text={s.text} right={dates[i] ? dayDate(dates[i]) : ''} />
      ))}
      {apply.error && <p className="mt-2 text-[13px] text-[#a32117]">{errorText(apply.error)}</p>}
    </Dialog>
  );
}

export function SaveTemplateDialog({ cardId, steps, onClose }: { cardId: string; steps: JbStep[]; onClose: () => void }) {
  const [name, setName] = useState('');
  const save = useJbMutation((n: string) => saveTemplateFromCard(cardId, n));
  const ordered = [...steps].sort((a, b) => a.sortOrder - b.sortOrder);
  const gaps = stepGaps(ordered, new Set(useBoard().data?.holidays ?? []));

  return (
    <Dialog
      title="Save checklist as a template"
      onClose={onClose}
      foot={
        <>
          <GhostButton onClick={onClose}>Cancel</GhostButton>
          <button type="button" disabled={save.isPending || !name.trim()} onClick={() => save.mutate(name, { onSuccess: onClose })} className={primary}>
            Save template
          </button>
        </>
      }
    >
      <label className="mb-1 block text-[13px] text-[#6a6b6d]">Template name</label>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mb-4 h-10 w-full rounded-[8px] border border-[#e7e6eb] px-3 outline-none focus:border-ph-purple"
      />
      <p className="mb-1.5 text-[13px] text-[#6a6b6d]">Templates save steps and working days. People and dates are not saved.</p>
      {ordered.map((s, i) => (
        <StepLine key={s.id} text={s.text} right={i === 0 ? 'Start' : `+${daysWord(gaps[i] ?? 0)}`} />
      ))}
      {save.error && <p className="mt-2 text-[13px] text-[#a32117]">{errorText(save.error)}</p>}
    </Dialog>
  );
}
