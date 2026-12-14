import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { moveCard, shiftLater, type JbStepResult } from '@/api/jobBoard';
import { errorText, useBoard, useJbMutation } from '@/hooks/useJobBoard';
import { dayDate, firstName } from '@/lib/jobBoard';
import { GhostButton } from './bits';

export interface PendingPrompt {
  cardId: string;
  result: JbStepResult;
  ticked: boolean;
}

const PREVIEW = 6;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function StepPrompt({ prompt, onClose }: { prompt: PendingPrompt; onClose: () => void }) {
  const board = useBoard().data;
  const [stage, setStage] = useState<'shift' | 'move'>(prompt.result.shift ? 'shift' : 'move');
  const shift = useJbMutation(({ id, days }: { id: string; days: number }) => shiftLater(id, days));
  const move = useJbMutation(({ listId }: { listId: string }) => moveCard(prompt.cardId, listId, 0));
  const { result } = prompt;

  const next = () => (stage === 'shift' && result.move ? setStage('move') : onClose());

  const moveTarget = result.move;
  const targetList = moveTarget ? board?.lists.find((l) => l.id === moveTarget.listId) : undefined;
  const targetPerson = targetList?.personId ? board?.people.find((p) => p.id === targetList.personId) : undefined;
  const whose = targetPerson ? `${firstName(targetPerson.name)}'s list` : (moveTarget?.listName ?? '');

  const s = result.shift;
  const days = s ? Math.abs(s.days) : 0;
  const back = s ? s.days > 0 : true;
  const opener = s
    ? prompt.ticked
      ? `You ticked ${s.stepText} ${plural(days, 'working day')} late.`
      : `You moved ${s.stepText} ${back ? 'back' : 'forward'} ${plural(days, 'working day')}.`
    : '';
  const open = result.steps.filter((st) => !st.doneAt);
  const from = s ? Math.max(0, open.findIndex((st) => st.id === s.stepId) - 1) : 0;
  const preview = open.slice(from, from + PREVIEW);
  const error = shift.error ?? move.error;

  return createPortal(
    <div data-jb-prompt className="fixed inset-0 z-[60] flex items-start justify-center bg-[rgba(31,24,38,0.42)] p-6 pt-[60px]">
      <div role="dialog" aria-modal="true" className="w-[560px] max-w-full overflow-hidden rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e7e6eb] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#1f2020]">{stage === 'shift' ? 'Checklist' : 'Move card'}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-[#6a6b6d] hover:text-[#1f2020]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-[18px]">
          {stage === 'shift' && s ? (
            <>
              <div className="rounded-[10px] border border-[#f2d48a] bg-[#fff6dc] px-3.5 py-3">
                <p className="text-sm text-[#1f2020]">
                  {opener} What should happen to the {plural(s.laterSteps, 'later step')}?
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={shift.isPending}
                    onClick={() => shift.mutate({ id: s.stepId, days: s.days }, { onSuccess: next })}
                    className="rounded-full bg-ph-purple px-3.5 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
                  >
                    {back ? 'Push' : 'Bring'} later steps {back ? 'back' : 'forward'} {plural(days, 'day')}
                  </button>
                  <GhostButton onClick={next}>Keep later dates</GhostButton>
                </div>
              </div>
              <div className="mt-2">
                {preview.map((st) => (
                  <div key={st.id} className="flex items-center gap-2.5 border-b border-[#e7e6eb] py-2">
                    <span className="h-4 w-4 shrink-0 rounded-[4px] border-2 border-[#b9b8bd]" />
                    <span className="flex-1 text-sm text-[#1f2020]">{st.text}</span>
                    {st.id === s.stepId && <span className="text-xs font-medium text-[#7a4b00]">{prompt.ticked ? 'ticked' : 'moved'}</span>}
                    <span className="text-[13px] text-[#4f5050]">{st.dueDate ? dayDate(st.dueDate) : ''}</span>
                  </div>
                ))}
                {open.length > from + PREVIEW && (
                  <div className="pt-2 text-[13px] text-[#6a6b6d]">+ {plural(open.length - from - PREVIEW, 'more step')}</div>
                )}
              </div>
            </>
          ) : (
            moveTarget && (
              <>
                <p className="text-sm text-[#1f2020]">The next step is with someone else. Move to {whose}?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={move.isPending}
                    onClick={() => move.mutate({ listId: moveTarget.listId }, { onSuccess: onClose })}
                    className="rounded-full bg-ph-purple px-3.5 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
                  >
                    Move to {whose}
                  </button>
                  <GhostButton onClick={onClose}>Keep it here</GhostButton>
                </div>
              </>
            )
          )}
          {error && <p className="mt-2 text-[13px] text-[#a32117]">{errorText(error)}</p>}
        </div>
        <div className="flex justify-end border-t border-[#e7e6eb] px-6 py-3.5">
          <GhostButton className="h-10 px-5 text-sm" onClick={onClose}>
            Close
          </GhostButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
