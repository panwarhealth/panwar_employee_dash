import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ts, type Holiday, type HolidayState } from '@/api/timesheets';
import { errorText } from '@/hooks/useTimesheets';
import { TsModal } from '@/components/timesheets/TsModal';
import { fmtDate, todayIso } from '@/lib/timesheets';

export const Route = createFileRoute('/app/timesheets/holidays')({
  component: HolidaysPage,
});

function HolidaysPage() {
  const queryClient = useQueryClient();
  const holidays = useQuery({ queryKey: ['ts', 'holidays'], queryFn: ts.holidays });
  const [past, setPast] = useState(false);
  const [adding, setAdding] = useState(false);

  const remove = useMutation({
    mutationFn: (h: Holiday) => ts.deleteHoliday(h.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ts'] }),
  });

  const today = todayIso();
  const shown = (holidays.data ?? []).filter((h) => (past ? h.date < today : h.date >= today));
  const years = [...new Set(shown.map((h) => h.date.slice(0, 4)))];
  if (past) years.reverse();

  return (
    <>
      <div className="head">
        <p className="hint" style={{ margin: 0 }}>
          Each person's state is set under Edit person. Their state's public holidays show as time
          off on the schedule.
        </p>
        <div className="weeknav">
          <button type="button" className="primary" onClick={() => setAdding(true)}>
            + New holiday
          </button>
          <button type="button" className="btn" onClick={() => setPast((p) => !p)}>
            {past ? 'View upcoming holidays' : 'View past holidays'} &rarr;
          </button>
        </div>
      </div>
      {(holidays.error || remove.error) && (
        <p className="err">{errorText(holidays.error ?? remove.error)}</p>
      )}
      {years.map((year) => (
        <div key={year} className="card rt" style={{ marginBottom: 16 }}>
          <table style={{ tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '38%' }} />
              <col style={{ width: '38%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>
                  <b style={{ color: 'var(--ink)' }}>{year}</b>
                </th>
                <th>NSW</th>
                <th>VIC</th>
              </tr>
            </thead>
            <tbody>
              {byDate(shown.filter((h) => h.date.startsWith(year))).map(([date, list]) => (
                <tr key={date}>
                  <td>
                    <b>{fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
                  </td>
                  {(['NSW', 'VIC'] as const).map((state) => {
                    const h = list.find((x) => x.state === state);
                    return (
                      <td key={state}>
                        {h && (
                          <>
                            {h.name}{' '}
                            <button
                              type="button"
                              className="link"
                              disabled={remove.isPending}
                              onClick={() => remove.mutate(h)}
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {holidays.data && years.length === 0 && (
        <div className="card">
          <div className="empty">None</div>
        </div>
      )}
      {adding && <HolidayModal onClose={() => setAdding(false)} />}
    </>
  );
}

const byDate = (list: Holiday[]) => {
  const map = new Map<string, Holiday[]>();
  for (const h of list) map.set(h.date, [...(map.get(h.date) ?? []), h]);
  return [...map.entries()];
};

function HolidayModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(todayIso());
  const [state, setState] = useState<HolidayState>('NSW');
  const [name, setName] = useState('');
  const save = useMutation({
    mutationFn: () => ts.createHoliday({ date, state, name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ts'] });
      onClose();
    },
  });

  return (
    <TsModal onClose={onClose}>
      <div className="tool">Public holiday</div>
      <div className="row" style={{ marginTop: 8 }}>
        <div className="field">
          <label>Date</label>
          <input
            className="inp"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label>State</label>
          <select
            className="sel"
            value={state}
            onChange={(e) => setState(e.target.value as HolidayState)}
          >
            <option value="NSW">NSW</option>
            <option value="VIC">VIC</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label>Holiday name</label>
        <input className="inp" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      {save.error && <p className="err">{errorText(save.error)}</p>}
      <div className="mfoot">
        <button
          type="button"
          className="primary"
          disabled={save.isPending}
          onClick={() => save.mutate()}
        >
          Save holiday
        </button>
        <button type="button" className="link" onClick={onClose}>
          Cancel
        </button>
      </div>
    </TsModal>
  );
}
