import type { ReportFrequency } from '@/api/timesheets';

export const FREQUENCIES: {
  value: ReportFrequency;
  label: string;
  covers: string;
  adminOnly?: boolean;
}[] = [
  {
    value: 'weekly',
    label: 'Every week',
    covers: 'It is sent at 7 am each Monday and covers the week before, Monday to Sunday.',
  },
  {
    value: 'monthly',
    label: 'Every month',
    covers: 'It is sent at 7 am on the first day of each month and covers the month before.',
  },
  {
    value: 'fiveminutes',
    label: 'Every 5 minutes (testing)',
    covers: 'It is sent every 5 minutes until the schedule is deleted and covers the week before.',
    adminOnly: true,
  },
];
