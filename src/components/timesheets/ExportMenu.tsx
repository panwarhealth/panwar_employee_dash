import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ts, type ReportFilter, type ReportFormat, type ReportFrequency } from '@/api/timesheets';
import { useAuth } from '@/hooks/useAuth';
import { errorText, useTsViewer } from '@/hooks/useTimesheets';
import { isAdmin } from '@/lib/timesheets';
import { ActionsMenu } from './ActionsMenu';
import { FREQUENCIES } from './reportFrequencies';
import { TsModal } from './TsModal';

export function ExportMenu({ filter }: { filter: ReportFilter }) {
  const [scheduling, setScheduling] = useState(false);
  return (
    <>
      <ActionsMenu
        label="Export"
        actions={[
          { label: 'Excel', onSelect: () => ts.exportReport(filter, 'xlsx') },
          { label: 'CSV', onSelect: () => ts.exportReport(filter, 'csv') },
          { label: 'Email on a schedule', onSelect: () => setScheduling(true) },
        ]}
      />
      {scheduling && <ScheduleModal filter={filter} onClose={() => setScheduling(false)} />}
    </>
  );
}

function ScheduleModal({ filter, onClose }: { filter: ReportFilter; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const admin = isAdmin(useTsViewer().data!.level);
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<ReportFrequency>('monthly');
  const [format, setFormat] = useState<ReportFormat>('xlsx');
  const save = useMutation({
    mutationFn: () =>
      ts.createReportSchedule({
        name,
        frequency,
        format,
        clientIds: filter.clientIds ?? [],
        jobIds: filter.jobIds ?? [],
        taskIds: filter.taskIds ?? [],
        personIds: filter.personIds ?? [],
        roles: filter.roles ?? [],
        openOnly: !!filter.openOnly,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ts', 'report-schedules'] });
      onClose();
    },
  });

  return (
    <TsModal onClose={onClose}>
      <div className="tool">Email this report on a schedule</div>
      <p className="hint" style={{ margin: '6px 0 14px' }}>
        The report is emailed to {user?.email ?? 'you'} as an attachment, using the clients, jobs,
        tasks and teammates currently selected. The timeframe on screen is not used.{' '}
        {FREQUENCIES.find((f) => f.value === frequency)!.covers}
      </p>
      <div className="field">
        <label>Report name</label>
        <input className="inp" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>How often</label>
        <select
          className="sel"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as ReportFrequency)}
        >
          {FREQUENCIES.filter((f) => admin || !f.adminOnly).map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>File type</label>
        <select
          className="sel"
          value={format}
          onChange={(e) => setFormat(e.target.value as ReportFormat)}
        >
          <option value="xlsx">Excel</option>
          <option value="csv">CSV</option>
        </select>
      </div>
      {save.error && <p className="err">{errorText(save.error)}</p>}
      <div className="mfoot">
        <button
          type="button"
          className="primary"
          disabled={save.isPending || name.trim() === ''}
          onClick={() => save.mutate()}
        >
          Schedule email
        </button>
        <button type="button" className="link" onClick={onClose}>
          Cancel
        </button>
      </div>
    </TsModal>
  );
}
