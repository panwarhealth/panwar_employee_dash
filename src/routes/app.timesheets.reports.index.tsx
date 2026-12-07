import { useState } from 'react';
import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ts, type GroupBy } from '@/api/timesheets';
import { errorText, useTsViewer } from '@/hooks/useTimesheets';
import { fmtDate, fmtDec, isManager } from '@/lib/timesheets';
import { ExportMenu } from '@/components/timesheets/ExportMenu';
import { FREQUENCIES } from '@/components/timesheets/reportFrequencies';
import { SaveReportButton } from '@/components/timesheets/SaveReportButton';
import { TimeframeBar } from '@/components/timesheets/TimeframeBar';
import {
  periodOf,
  toFilter,
  validateReportSearch,
  type ReportSearch,
} from '@/components/timesheets/reportSearch';

export const Route = createFileRoute('/app/timesheets/reports/')({
  validateSearch: validateReportSearch,
  component: ReportsPage,
});

const GROUP_TABS: {
  value: GroupBy;
  label: string;
  idKey: keyof ReportSearch;
  filterBy: string;
}[] = [
  { value: 'client', label: 'Clients', idKey: 'clientIds', filterBy: 'client' },
  { value: 'job', label: 'Jobs', idKey: 'jobIds', filterBy: 'job' },
  { value: 'task', label: 'Tasks', idKey: 'taskIds', filterBy: 'task' },
  { value: 'person', label: 'Teammates', idKey: 'personIds', filterBy: 'teammate' },
];

function ReportsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [tab, setTab] = useState<'time' | 'saved' | 'scheduled'>('time');
  const [find, setFind] = useState('');
  const manager = isManager(useTsViewer().data!.level);
  const group = GROUP_TABS.find((g) => g.value === (search.group ?? 'client'))!;
  const period = periodOf(search);
  const filter = toFilter(search);
  const summary = useQuery({
    queryKey: ['ts', 'summary', filter, group.value],
    queryFn: () => ts.summary(filter, group.value),
    enabled: tab === 'time',
  });
  const set = (next: Partial<ReportSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...next }) });
  const term = find.trim().toLowerCase();
  const rows = (summary.data?.rows ?? []).filter((r) => r.name.toLowerCase().includes(term));
  const max = Math.max(...rows.map((r) => r.hours), 0.01);
  const shownTotal = term ? rows.reduce((sum, r) => sum + r.hours, 0) : (summary.data?.total ?? 0);
  const detailedSearch = {
    ...search,
    period,
    from: filter.from,
    to: filter.to,
    group: undefined,
  };

  return (
    <>
      <div className="jh" style={{ marginTop: 0 }}>
        <div className="jtabs" style={{ margin: 0, border: 0 }}>
          <button
            type="button"
            className={tab === 'time' ? 'on' : ''}
            onClick={() => setTab('time')}
          >
            Time
          </button>
          <button
            type="button"
            className={tab === 'saved' ? 'on' : ''}
            onClick={() => setTab('saved')}
          >
            Saved reports
          </button>
          <button
            type="button"
            className={tab === 'scheduled' ? 'on' : ''}
            onClick={() => setTab('scheduled')}
          >
            Scheduled emails
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: '/app/timesheets/reports/activity' })}
          >
            Activity log
          </button>
        </div>
        <Link className="primary" to="/app/timesheets/reports/detailed" search={detailedSearch}>
          Detailed time report
        </Link>
      </div>

      {tab === 'saved' ? (
        <SavedReports />
      ) : tab === 'scheduled' ? (
        <ScheduledEmails />
      ) : (
        <>
          <div
            className="head"
            style={{ borderBottom: '1px solid var(--line)', paddingBottom: 14 }}
          >
            <TimeframeBar period={period} from={filter.from} to={filter.to} onChange={set} />
            <SaveReportButton />
          </div>
          <div className="card rsum">
            <span>Total hours</span>
            <b>{fmtDec(summary.data?.total ?? 0)}</b>
          </div>
          <div className="jtabs">
            {GROUP_TABS.map((g) => (
              <button
                key={g.value}
                type="button"
                className={g === group ? 'on' : ''}
                onClick={() => {
                  setFind('');
                  set({ group: g.value });
                }}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="rtools">
            <input
              className="inp"
              placeholder={`Filter by ${group.filterBy}`}
              style={{ width: 280, marginRight: 'auto' }}
              value={find}
              onChange={(e) => setFind(e.target.value)}
            />
            <label className="ck2" style={{ color: 'var(--ink-2)', marginRight: 6 }}>
              <input
                type="checkbox"
                checked={!!search.openOnly}
                onChange={(e) => set({ openOnly: e.target.checked || undefined })}
              />{' '}
              Open jobs only
            </label>
            <ExportMenu filter={filter} />
          </div>
          {summary.error && <p className="err">{errorText(summary.error)}</p>}
          <div className="card rt">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="rh" style={{ width: 90 }}>
                    Hours
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link
                        to="/app/timesheets/reports/detailed"
                        search={{ ...detailedSearch, [group.idKey]: r.id }}
                      >
                        {r.name}
                      </Link>
                    </td>
                    <td className="rh">{fmtDec(r.hours)}</td>
                    <td style={{ width: '45%' }}>
                      {manager && group.value === 'person' && (
                        <Link
                          className="btn"
                          style={{ float: 'right', marginLeft: 10 }}
                          to="/app/timesheets/team/$personId"
                          params={{ personId: r.id }}
                          search={{ week: filter.from }}
                        >
                          Timesheet
                        </Link>
                      )}
                      <span className="hb" style={{ width: `${(r.hours / max) * 100}%` }} />
                    </td>
                  </tr>
                ))}
                {rows.length > 0 && (
                  <tr className="tot">
                    <td>Total</td>
                    <td className="rh">{fmtDec(shownTotal)}</td>
                    <td />
                  </tr>
                )}
              </tbody>
            </table>
            {summary.data && rows.length === 0 && (
              <div className="empty">
                {term ? `No ${group.filterBy} matches the filter` : 'No time in this timeframe'}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

function SavedReports() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const reports = useQuery({
    queryKey: ['ts', 'saved-reports'],
    queryFn: ts.savedReports,
  });
  const remove = useMutation({
    mutationFn: ts.deleteSavedReport,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ts', 'saved-reports'] }),
  });

  return (
    <div className="card rt saved">
      {(reports.error || remove.error) && (
        <p className="err">{errorText(reports.error ?? remove.error)}</p>
      )}
      <table>
        <tbody>
          {reports.data?.map((r) => (
            <tr key={r.id}>
              <td>
                <a onClick={() => router.history.push(r.query)}>{r.name}</a>
              </td>
              <td className="hint">
                Saved{' '}
                {fmtDate(r.createdAt.slice(0, 10), {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </td>
              <td className="ja">
                <button type="button" className="link" onClick={() => remove.mutate(r.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {reports.data?.length === 0 && (
        <div className="empty">No saved reports yet. Use Save report on any report.</div>
      )}
    </div>
  );
}

function ScheduledEmails() {
  const queryClient = useQueryClient();
  const schedules = useQuery({
    queryKey: ['ts', 'report-schedules'],
    queryFn: ts.reportSchedules,
  });
  const remove = useMutation({
    mutationFn: ts.deleteReportSchedule,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ts', 'report-schedules'] }),
  });
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="card rt saved">
      {(schedules.error || remove.error) && (
        <p className="err">{errorText(schedules.error ?? remove.error)}</p>
      )}
      <table>
        <tbody>
          {schedules.data?.map((s) => (
            <tr key={s.id}>
              <td>
                <Link
                  to="/app/timesheets/reports/detailed"
                  search={{
                    period: s.frequency === 'monthly' ? 'month' : 'week',
                    clientIds: s.clientIds.join(',') || undefined,
                    jobIds: s.jobIds.join(',') || undefined,
                    taskIds: s.taskIds.join(',') || undefined,
                    personIds: s.personIds.join(',') || undefined,
                    roles: s.roles.join('|') || undefined,
                    openOnly: s.openOnly || undefined,
                  }}
                >
                  {s.name}
                </Link>
              </td>
              <td className="hint">
                {FREQUENCIES.find((f) => f.value === s.frequency)!.label},{' '}
                {s.format === 'xlsx' ? 'Excel' : 'CSV'}
              </td>
              <td className="hint">Next email {day(s.nextSendAt)}</td>
              <td className="hint">
                {s.lastSentAt ? `Last sent ${day(s.lastSentAt)}` : 'Not sent yet'}
              </td>
              <td className="ja">
                <button type="button" className="link" onClick={() => remove.mutate(s.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {schedules.data?.length === 0 && (
        <div className="empty">
          No scheduled emails yet. Open a report, select Export, then Email on a schedule.
        </div>
      )}
    </div>
  );
}
