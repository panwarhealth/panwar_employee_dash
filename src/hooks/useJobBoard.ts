import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  findJobs,
  getBell,
  getActivity,
  getAdminLists,
  getBoard,
  getCalendar,
  getCalendarFeed,
  getCard,
  getClients,
  getFeed,
  getFinancials,
  getMe,
  getNotifySettings,
  getTags,
  getTemplates,
  searchCards,
  type JbLogQuery,
} from '@/api/jobBoard';
import { ApiError } from '@/api/client';

export const jbKeys = {
  all: ['jb'] as const,
  board: ['jb', 'board'] as const,
  me: ['jb', 'me'] as const,
  bell: ['jb', 'bell'] as const,
  adminLists: ['jb', 'admin-lists'] as const,
  activity: (query: JbLogQuery) => ['jb', 'activity', query] as const,
  calendar: (from: string, to: string, people: string[]) => ['jb', 'calendar', from, to, people.join(',')] as const,
  calendarFeed: ['jb', 'calendar-feed'] as const,
  notifySettings: ['jb', 'notify-settings'] as const,
  tags: ['jb', 'tags'] as const,
  templates: ['jb', 'templates'] as const,
  clients: ['jb', 'clients'] as const,
  search: (q: string) => ['jb', 'search', q] as const,
  jobs: (q: string) => ['jb', 'jobs', q] as const,
  card: (id: string) => ['jb', 'card', id] as const,
  feed: (id: string) => ['jb', 'feed', id] as const,
  financials: (id: string) => ['jb', 'financials', id] as const,
};

const noRetryOnClientError = (count: number, error: unknown) =>
  !(error instanceof ApiError && error.status < 500) && count < 2;

export const useBoard = () => useQuery({ queryKey: jbKeys.board, queryFn: getBoard });

export const useBell = () => useQuery({ queryKey: jbKeys.bell, queryFn: getBell, refetchInterval: 60_000 });

export const useCalendar = (from: string, to: string, people: string[]) =>
  useQuery({ queryKey: jbKeys.calendar(from, to, people), queryFn: () => getCalendar(from, to, people), placeholderData: keepPreviousData });

export const useCalendarFeed = (enabled: boolean) =>
  useQuery({ queryKey: jbKeys.calendarFeed, queryFn: getCalendarFeed, enabled, staleTime: Infinity });

export const useActivity = (query: JbLogQuery) =>
  useInfiniteQuery({
    queryKey: jbKeys.activity(query),
    queryFn: ({ pageParam }) => getActivity(query, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    placeholderData: keepPreviousData,
  });

export const useAdminLists = (enabled: boolean) => useQuery({ queryKey: jbKeys.adminLists, queryFn: getAdminLists, enabled });

export const useNotifySettings = () => useQuery({ queryKey: jbKeys.notifySettings, queryFn: getNotifySettings });

export const useMeView = () => useQuery({ queryKey: jbKeys.me, queryFn: getMe });

export const useTemplates = () => useQuery({ queryKey: jbKeys.templates, queryFn: getTemplates });

export const useTags = () => useQuery({ queryKey: jbKeys.tags, queryFn: getTags });

export const useClients = () => useQuery({ queryKey: jbKeys.clients, queryFn: getClients, staleTime: 5 * 60_000 });

export const useSearch = (q: string) =>
  useQuery({ queryKey: jbKeys.search(q), queryFn: () => searchCards(q), enabled: q.length > 0 });

export const useJobSearch = (q: string) =>
  useQuery({ queryKey: jbKeys.jobs(q), queryFn: () => findJobs(q), enabled: q.trim().length > 0 });

export const useCard = (id: string) =>
  useQuery({ queryKey: jbKeys.card(id), queryFn: () => getCard(id), retry: noRetryOnClientError });

export const useFeed = (id: string) => useQuery({ queryKey: jbKeys.feed(id), queryFn: () => getFeed(id) });

export const useFinancials = (id: string, linked: boolean) =>
  useQuery({ queryKey: jbKeys.financials(id), queryFn: () => getFinancials(id), enabled: linked });

export function useJbMutation<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: jbKeys.all }),
  });
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.');
