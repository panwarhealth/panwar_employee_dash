import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tickStep, updateStep } from '@/api/jobBoard';
import type { ScheduleStep } from '@/api/timesheets';
import { addDays, daysApart, todayIso } from '@/lib/timesheets';

const MAX_SPAN = 5;
const LANE = 30;

export function ScheduleSteps({
  steps,
  start,
  days,
  grid,
}: {
  steps: ScheduleStep[];
  start: string;
  days: number;
  grid: React.CSSProperties;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [drag, setDrag] = useState<{ id: string; days: number } | null>(null);
  const dragged = useRef(false);
  const today = todayIso();
  const pct = (n: number) => `${(n / days) * 100}%`;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['ts', 'schedule'] });
  const move = useMutation({
    mutationFn: (v: { step: ScheduleStep; dueDate: string }) =>
      updateStep(v.step.stepId, {
        text: v.step.text,
        personId: v.step.personId,
        dueDate: v.dueDate,
      }),
    onSettled: async () => {
      await refresh();
      setDrag(null);
    },
  });
  const tick = useMutation({
    mutationFn: (step: ScheduleStep) => tickStep(step.stepId, !step.done),
    onSettled: refresh,
  });

  const dayOf = (step: ScheduleStep) =>
    daysApart(start, step.dueDate) + (drag?.id === step.stepId ? drag.days : 0);
  const sorted = [...steps].sort((a, b) => dayOf(a) - dayOf(b));
  const placed = sorted.map((step, i) => {
    const at = dayOf(step);
    const next = sorted.slice(i + 1).find((s) => dayOf(s) > at);
    const lane = sorted.slice(0, i).filter((s) => dayOf(s) === at).length;
    return {
      step,
      at,
      lane,
      span: Math.max(1, Math.min(MAX_SPAN, (next ? dayOf(next) : days) - at)),
    };
  });
  const lanes = Math.max(1, ...placed.map((p) => p.lane + 1));

  const startDrag = (e: ReactPointerEvent, step: ScheduleStep) => {
    if (e.button !== 0 || move.isPending) return;
    const width =
      (e.currentTarget as HTMLElement).closest('.fc-grid')!.getBoundingClientRect().width / days;
    const x0 = e.clientX;
    let shift = 0;
    dragged.current = false;
    const onMove = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - x0) > 4) dragged.current = true;
      shift = Math.round((ev.clientX - x0) / width);
      if (dragged.current) setDrag({ id: step.stepId, days: shift });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!dragged.current || shift === 0) return setDrag(null);
      move.mutate({ step, dueDate: addDays(step.dueDate, shift) });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="fc-row fc-k fc-steps" style={{ minHeight: 38 + (lanes - 1) * LANE }}>
      <div className="fc-l">
        <div>
          <small>Checklist</small>
        </div>
      </div>
      <div className="fc-t fc-grid" style={grid}>
        {placed.map(({ step, at, lane, span }) => {
          if (at < 0 || at >= days) return null;
          const late = !step.done && step.dueDate < today;
          return (
            <div
              key={step.stepId}
              role="button"
              tabIndex={0}
              title={`${step.jobCode} ${step.text}. Drag to change the date, or click to open the card.`}
              className={[
                'fstep',
                step.done ? 'done' : '',
                late ? 'late' : '',
                drag?.id === step.stepId ? 'dragging' : '',
              ].join(' ')}
              style={{ left: pct(at), maxWidth: pct(span), top: 6 + lane * LANE }}
              onPointerDown={(e) => startDrag(e, step)}
              onClick={() => {
                if (!dragged.current)
                  void navigate({ to: '/app/board', search: { card: step.cardId } });
              }}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                void navigate({ to: '/app/board', search: { card: step.cardId } })
              }
            >
              <button
                type="button"
                aria-label={step.done ? `Untick ${step.text}` : `Tick ${step.text}`}
                className="fstep-tick"
                disabled={tick.isPending}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  tick.mutate(step);
                }}
              >
                {step.done ? '✓' : ''}
              </button>
              <span>{step.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
