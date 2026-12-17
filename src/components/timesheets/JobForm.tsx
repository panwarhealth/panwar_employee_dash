import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ts, type JobDetail } from '@/api/timesheets';
import { errorText, useTsViewer } from '@/hooks/useTimesheets';
import { fmtDec, JOB_COLOURS } from '@/lib/timesheets';
import { ClientModal } from './ClientModal';

const DEFAULT_ALERT = 80;

export function JobForm({
  job,
  copyOf = null,
  onSaved,
  onCancel,
}: {
  job: JobDetail | null;
  copyOf?: JobDetail | null;
  onSaved: (job: JobDetail) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const viewer = useTsViewer().data!;
  const clients = useQuery({
    queryKey: ['ts', 'clients'],
    queryFn: ts.clients,
  });
  const tasks = useQuery({ queryKey: ['ts', 'tasks'], queryFn: ts.tasks });
  const people = useQuery({ queryKey: ['ts', 'people'], queryFn: ts.people });
  const active = (people.data ?? []).filter((p) => !p.archived && !p.isPlaceholder);

  const src = job ?? copyOf;
  const [clientId, setClientId] = useState(src?.clientId ?? '');
  const [title, setTitle] = useState(src?.title ?? '');
  const [code, setCode] = useState(job?.code ?? '');
  const [isLeave, setIsLeave] = useState(src?.isLeave ?? false);
  const [color, setColor] = useState(src?.color ?? '');
  const colorLabels = useQuery({ queryKey: ['ts', 'color-labels'], queryFn: ts.colorLabels });
  const [createCard, setCreateCard] = useState(true);
  const [createFolder, setCreateFolder] = useState(true);
  const [folderFailed, setFolderFailed] = useState<{ job: JobDetail; message: string } | null>(null);
  const [quote, setQuote] = useState(job?.quoteNumber ?? '');
  const [po, setPo] = useState(job?.poNumber ?? '');
  const [invoice, setInvoice] = useState(job?.invoiceNumber ?? '');
  const [byTask, setByTask] = useState(src ? src.budget !== null : true);
  const [alertOn, setAlertOn] = useState(src ? src.alertPercent !== null : true);
  const [alertPercent, setAlertPercent] = useState(String(src?.alertPercent ?? DEFAULT_ALERT));
  const [budgets, setBudgets] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (src?.tasks ?? []).map((t) => [t.taskId, t.budget === null ? '' : String(t.budget)]),
    ),
  );
  const [canLog, setCanLog] = useState<Set<string> | null>(null);
  const [managers, setManagers] = useState<Set<string>>(
    () =>
      new Set(
        src ? src.people.filter((p) => p.isManager).map((p) => p.personId) : [viewer.personId],
      ),
  );
  const [addingClient, setAddingClient] = useState(false);

  useEffect(() => {
    if (src || !tasks.data || Object.keys(budgets).length > 0) return;
    setBudgets(Object.fromEntries(tasks.data.filter((t) => t.isCommon).map((t) => [t.id, ''])));
  }, [src, tasks.data, budgets]);

  useEffect(() => {
    if (canLog || !people.data) return;
    setCanLog(
      new Set(
        !src || src.everyone
          ? active.map((p) => p.id)
          : src.people.filter((p) => p.canLog).map((p) => p.personId),
      ),
    );
  }, [canLog, people.data, src, active]);

  const next = useQuery({
    queryKey: ['ts', 'next-code', clientId],
    queryFn: () => ts.nextCode(clientId),
    enabled: !!clientId,
  });
  useEffect(() => {
    if (!job && next.data) {
      setCode(next.data.code ?? '');
      if (!copyOf) setColor(next.data.lastColor ?? '');
    }
  }, [job, copyOf, next.data]);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        clientId,
        code,
        title,
        isLeave,
        color: color || null,
        alertPercent: alertOn ? Number(alertPercent) : null,
        tasks: Object.entries(budgets).map(([taskId, b]) => ({
          taskId,
          budgetHours: byTask && b.trim() !== '' ? Number(b) : null,
        })),
        people: [...(canLog ?? [])].map((personId) => ({
          personId,
          isManager: managers.has(personId),
        })),
        quoteNumber: quote.trim() || null,
        poNumber: po.trim() || null,
        invoiceNumber: invoice.trim() || null,
        createCard: !job && createCard,
      };
      if (job) return { saved: await ts.updateJob(job.id, body), folderError: null };
      const saved = await ts.createJob(body);
      const folderError = createFolder
        ? await ts.createJobFolder(saved.id).then(
            () => null,
            (e: unknown) => errorText(e),
          )
        : null;
      return { saved, folderError };
    },
    onSuccess: ({ saved, folderError }) => {
      queryClient.invalidateQueries({ queryKey: ['ts'] });
      if (folderError) setFolderFailed({ job: saved, message: folderError });
      else onSaved(saved);
    },
  });

  const toggle = (set: Set<string>, id: string, on: boolean) => {
    const copy = new Set(set);
    if (on) copy.add(id);
    else copy.delete(id);
    return copy;
  };

  const chosen = (tasks.data ?? []).filter((t) => t.id in budgets);
  const others = (tasks.data ?? []).filter((t) => !(t.id in budgets) && !t.archived);
  const total = Object.values(budgets).reduce((s, b) => s + (Number(b) || 0), 0);

  return (
    <>
      <div className="card nf">
        <div className="nfr">
          <label>Client</label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="sel"
              style={{ flex: 1 }}
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            >
              <option value="">Pick a client</option>
              {clients.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <span className="hint">or</span>
            <button type="button" className="btn" onClick={() => setAddingClient(true)}>
              + New client
            </button>
          </div>
        </div>
        <div className="nfr">
          <label>Job name</label>
          <input
            className="inp"
            style={{ width: '100%' }}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="nfr">
          <label>Job code</label>
          <div>
            <div
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <input
                className="inp"
                style={{ width: 140 }}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
              {!job && next.data?.lastJob && (
                <span className="hint">
                  Last job code: {next.data.lastJob}
                </span>
              )}
            </div>
            {!job && (
              <small>
                Filled in with the next code for this client. Type over it if the client gave you a
                code.
              </small>
            )}
          </div>
        </div>
        <div className="nfr">
          <label>Job board</label>
          {job ? (
            job.cardId ? (
              <Link to="/app/board" search={{ card: job.cardId }}>
                {job.code} | {job.title}
              </Link>
            ) : job.trelloCardUrl ? (
              <a href={job.trelloCardUrl} target="_blank" rel="noreferrer">
                Trello card &#8599;
              </a>
            ) : (
              <span className="hint">No card. Link this job from a card's Settings tab.</span>
            )
          ) : (
            <label className="ck2">
              <input
                type="checkbox"
                checked={createCard}
                onChange={(e) => setCreateCard(e.target.checked)}
              />{' '}
              Create a card in To be briefed from the Job Card Template
            </label>
          )}
        </div>
        {!job && (
          <div className="nfr">
            <label>SharePoint</label>
            <label className="ck2">
              <input
                type="checkbox"
                checked={createFolder}
                onChange={(e) => setCreateFolder(e.target.checked)}
              />{' '}
              Create the job folder in SharePoint with the standard subfolders
            </label>
          </div>
        )}
        <div className="nfr">
          <label>Colour</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <i
              className="swatch"
              style={{ background: color ? JOB_COLOURS[color] : 'transparent' }}
            />
            <select
              className="sel"
              style={{ width: 200 }}
              value={color}
              onChange={(e) => setColor(e.target.value)}
            >
              <option value="">No colour</option>
              {colorLabels.data?.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name.charAt(0).toUpperCase() + c.name.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {(
          [
            ['Quote', quote, setQuote],
            ['PO number', po, setPo],
            ['Invoice', invoice, setInvoice],
          ] as const
        ).map(([label, value, set]) => (
          <div className="nfr" key={label}>
            <label>{label}</label>
            <input
              className="inp"
              style={{ width: 200 }}
              maxLength={60}
              value={value}
              onChange={(e) => set(e.target.value)}
            />
          </div>
        ))}
        <div className="nfr">
          <label>Leave</label>
          <label className="ck2">
            <input
              type="checkbox"
              checked={isLeave}
              onChange={(e) => setIsLeave(e.target.checked)}
            />{' '}
            Time on this job is leave
          </label>
        </div>
        <div className="nfr top">
          <label>Budget</label>
          <div>
            <select
              className="sel"
              value={byTask ? 'task' : 'none'}
              onChange={(e) => setByTask(e.target.value === 'task')}
            >
              <option value="task">Hours per task</option>
              <option value="none">No budget</option>
            </select>
            {byTask && (
              <label className="ck2" style={{ marginTop: 12 }}>
                <input
                  type="checkbox"
                  checked={alertOn}
                  onChange={(e) => setAlertOn(e.target.checked)}
                />{' '}
                Send email alerts if the job exceeds
                <input
                  className="inp"
                  style={{
                    width: 56,
                    textAlign: 'right',
                    padding: '4px 8px',
                    margin: '0 4px',
                  }}
                  value={alertPercent}
                  onChange={(e) => setAlertPercent(e.target.value)}
                />
                % of budget
              </label>
            )}
          </div>
        </div>
        <div className="nfr top">
          <label>Tasks</label>
          <div>
            <table className="nft">
              <thead>
                <tr>
                  <th />
                  {byTask && <th className="rh">Budget hours</th>}
                </tr>
              </thead>
              <tbody>
                {chosen.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <label className="ck2">
                        <input
                          type="checkbox"
                          checked
                          onChange={() =>
                            setBudgets((b) =>
                              Object.fromEntries(Object.entries(b).filter(([id]) => id !== t.id)),
                            )
                          }
                        />{' '}
                        {t.name}
                      </label>
                    </td>
                    {byTask && (
                      <td className="rh">
                        <input
                          className="inp"
                          value={budgets[t.id]}
                          onChange={(e) =>
                            setBudgets((b) => ({
                              ...b,
                              [t.id]: e.target.value,
                            }))
                          }
                        />
                      </td>
                    )}
                  </tr>
                ))}
                {byTask && (
                  <tr className="tot">
                    <td>Total</td>
                    <td className="rh">{fmtDec(total)}</td>
                  </tr>
                )}
              </tbody>
            </table>
            {others.length > 0 && (
              <select
                className="sel"
                value=""
                onChange={(e) =>
                  e.target.value && setBudgets((b) => ({ ...b, [e.target.value]: '' }))
                }
              >
                <option value="">+ Add task</option>
                {others.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        <div className="nfr top">
          <label>Team</label>
          <div>
            <table className="nft">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="link"
                      style={{ fontSize: 13 }}
                      onClick={() =>
                        setCanLog(
                          new Set(canLog?.size === active.length ? [] : active.map((p) => p.id)),
                        )
                      }
                    >
                      Select all / none
                    </button>
                  </th>
                  <th className="rh">Manages this job</th>
                </tr>
              </thead>
              <tbody>
                {active.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <label className="ck2">
                        <input
                          type="checkbox"
                          checked={canLog?.has(p.id) ?? false}
                          onChange={(e) =>
                            setCanLog(toggle(canLog ?? new Set(), p.id, e.target.checked))
                          }
                        />{' '}
                        {p.firstName} {p.lastName}
                      </label>
                    </td>
                    <td className="rh">
                      <input
                        type="checkbox"
                        checked={managers.has(p.id)}
                        onChange={(e) => {
                          setManagers(toggle(managers, p.id, e.target.checked));
                          if (e.target.checked) setCanLog(toggle(canLog ?? new Set(), p.id, true));
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <small>Everyone ticked can log time to this job. Managers get the budget alert.</small>
          </div>
        </div>
      </div>
      {save.error && <p className="err">{errorText(save.error)}</p>}
      {folderFailed && (
        <p className="err">
          The job was saved, but its SharePoint folder could not be created. {folderFailed.message} The
          folder can be created from the job's card on the job board, or directly in SharePoint.
        </p>
      )}
      <div className="wfoot">
        {folderFailed ? (
          <button type="button" className="primary" onClick={() => onSaved(folderFailed.job)}>
            Continue to the job
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={save.isPending || !clientId}
            onClick={() => save.mutate()}
          >
            Save job
          </button>
        )}
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
      {addingClient && (
        <ClientModal
          client={null}
          onClose={() => setAddingClient(false)}
          onSaved={(c) => setClientId(c.id)}
        />
      )}
    </>
  );
}
