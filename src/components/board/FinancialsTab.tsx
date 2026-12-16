import { Link } from '@tanstack/react-router';
import { Lock } from 'lucide-react';
import type { JbCard } from '@/api/jobBoard';
import { errorText, useFinancials } from '@/hooks/useJobBoard';
import { cn } from '@/lib/utils';

const hours = (n: number) => `${Number(n.toFixed(2))}h`;
const th = 'px-3 pb-2 align-bottom text-xs font-medium text-[#6a6b6d]';
const num = 'w-[190px] text-right';

export function FinancialsTab({ card }: { card: JbCard }) {
  const fin = useFinancials(card.id, !!card.job);
  const linked = !!card.job;
  const data = fin.data;
  const quotedTotal = data?.rows.reduce((a, r) => a + (r.quoted ?? 0), 0) ?? 0;
  const usedTotal = data?.rows.reduce((a, r) => a + r.used, 0) ?? 0;

  const tiles: { label: string; value: string | null | undefined }[] = [
    { label: 'Quote', value: data?.quoteNumber },
    { label: 'PO number', value: data?.poNumber },
    { label: 'Invoice', value: data?.invoiceNumber },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <section className="rounded-[12px] border border-[#e7e6eb] bg-[#f5f0fa] px-[18px] py-4">
        <div className="mb-3 flex items-center gap-2.5">
          <h3 className="text-[15px] font-semibold text-[#1f2020]">Financials</h3>
          <span className="flex-1" />
          {linked && card.job ? (
            <span className="flex items-center gap-1.5 text-xs text-[#6a6b6d]">
              <Lock className="h-3 w-3" />
              Read-only. These come from Justin job
              <Link to="/app/timesheets/jobs/$jobId" params={{ jobId: card.job.id }} className="font-medium text-ph-purple">
                {card.job.code}
              </Link>
            </span>
          ) : (
            <span className="text-xs text-[#6a6b6d]">Link a Justin job in the Settings tab to fill these in</span>
          )}
        </div>
        <table className="mb-3.5 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e7e6eb]">
              <th className={`${th} text-left`}>Task</th>
              <th className={`${th} ${num}`}>Quoted hours</th>
              <th className={`${th} ${num}`}>
                Hours used so far
                <small className="block text-[11px] text-[#a7a6ad]">From Justin timesheets</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {!linked && (
              <tr className="border-b border-[#e7e6eb]">
                <td colSpan={3} className="px-3 py-4 font-medium text-[#8a8b8d]">
                  Hours by task show here once a Justin job is linked
                </td>
              </tr>
            )}
            {linked && fin.isLoading && (
              <tr className="border-b border-[#e7e6eb]">
                <td colSpan={3} className="px-3 py-4 text-[#8a8b8d]">
                  Loading…
                </td>
              </tr>
            )}
            {linked && fin.isError && (
              <tr className="border-b border-[#e7e6eb]">
                <td colSpan={3} className="px-3 py-4 text-[#a32117]">
                  {errorText(fin.error)}
                </td>
              </tr>
            )}
            {data?.rows.length === 0 && (
              <tr className="border-b border-[#e7e6eb]">
                <td colSpan={3} className="px-3 py-4 font-medium text-[#8a8b8d]">
                  This job has no tasks yet
                </td>
              </tr>
            )}
            {data?.rows.map((r) => (
              <tr key={r.task} className="border-b border-[#e7e6eb]">
                <td className="px-3 py-2.5 text-[#1f2020]">{r.task}</td>
                <td className={`px-3 py-2.5 text-[#1f2020] ${num}`}>{r.quoted === null ? '-' : hours(r.quoted)}</td>
                <td className={`px-3 py-2.5 text-[#1f2020] ${num}`}>{hours(r.used)}</td>
              </tr>
            ))}
            <tr className="bg-[#f7f6f9] font-semibold">
              <td className="px-3 py-2.5 text-[#1f2020]">Total</td>
              <td className={cn('px-3 py-2.5', num, linked ? 'text-[#1f2020]' : 'font-medium text-[#8a8b8d]')}>
                {linked ? hours(quotedTotal) : 'Not linked'}
              </td>
              <td className={cn('px-3 py-2.5', num, linked ? 'text-[#1f2020]' : 'font-medium text-[#8a8b8d]')}>
                {linked ? hours(usedTotal) : 'Not linked'}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="grid grid-cols-3 gap-3">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-[10px] bg-[#f7f6f9] px-[18px] py-4">
              <small className="mb-1 block text-[13px] text-[#6a6b6d]">{t.label}</small>
              <b className={cn('text-[22px]', t.value ? 'font-semibold text-[#1f2020]' : 'font-medium text-[#8a8b8d]')}>
                {!linked ? 'Not linked' : t.value || 'Not yet'}
              </b>
            </div>
          ))}
        </div>
        {card.job && (
          <Link
            to="/app/timesheets/jobs/$jobId"
            params={{ jobId: card.job.id }}
            className="mt-[18px] inline-block text-[13px] font-medium text-ph-purple hover:underline"
          >
            Open job {card.job.code} in Justin
          </Link>
        )}
      </section>
    </div>
  );
}
