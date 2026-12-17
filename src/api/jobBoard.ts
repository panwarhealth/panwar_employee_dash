import { apiDownload, apiFetch, BASE_URL } from './client';

export const LOOK = { Colour: 0, Quiet: 1 } as const;
export type JbLook = (typeof LOOK)[keyof typeof LOOK];

export const NOTIFY = { Tag: 0, Step: 1, Move: 2, Due: 3, Follow: 4 } as const;
export type JbNotifyKind = (typeof NOTIFY)[keyof typeof NOTIFY];

export const FOLLOW_REASON = { InTheirList: 0, OnTheChecklist: 1, AddedByAdmin: 2 } as const;
export type JbFollowReason = (typeof FOLLOW_REASON)[keyof typeof FOLLOW_REASON];

export interface JbPerson {
  id: string;
  name: string;
  isContractor: boolean;
  hasAccess: boolean;
}

export interface JbClient {
  id: string;
  name: string;
  color: string | null;
  logoUrl: string | null;
}

export interface JbTile {
  id: string;
  listId: string;
  sortOrder: number;
  code: string | null;
  title: string;
  client: JbClient | null;
  isPrivate: boolean;
  stepsTotal: number;
  stepsDone: number;
  stepsLate: number;
  nextDue: string | null;
  commentCount: number;
  personIds: string[];
  tags: string[];
  mirrorListIds: string[];
  archived: boolean;
}

export interface JbList {
  id: string;
  name: string;
  personId: string | null;
  sortOrder: number;
}

export interface JbBoard {
  meId: string;
  isAdmin: boolean;
  look: JbLook;
  lists: JbList[];
  cards: JbTile[];
  people: JbPerson[];
  holidays: string[];
}

export interface JbStep {
  id: string;
  text: string;
  personId: string | null;
  dueDate: string | null;
  doneAt: string | null;
  sortOrder: number;
}

export interface JbLink {
  id: string;
  title: string;
  url: string;
  isFile: boolean;
}

export function linkHref(cardId: string, link: JbLink) {
  return link.isFile ? `${BASE_URL}/jb/cards/${cardId}/links/${link.id}/file` : link.url;
}

export interface JbJobRef {
  id: string;
  code: string;
  title: string;
}

export interface JbFollower {
  personId: string;
  reason: JbFollowReason;
}

export interface JbCard {
  id: string;
  listId: string;
  code: string | null;
  title: string;
  description: string;
  client: JbClient | null;
  job: JbJobRef | null;
  showOnSchedule: boolean;
  isPrivate: boolean;
  isTemplate: boolean;
  archived: boolean;
  createdInJustin: boolean;
  createdAt: string;
  dueDate: string | null;
  seenAt: string | null;
  steps: JbStep[];
  tags: string[];
  links: JbLink[];
  accessIds: string[];
  followers: JbFollower[];
  mirrorListIds: string[];
}

export interface JbShiftPrompt {
  stepId: string;
  stepText: string;
  days: number;
  laterSteps: number;
}

export interface JbMovePrompt {
  listId: string;
  listName: string;
}

export interface JbCalendarStep {
  stepId: string;
  text: string;
  dueDate: string;
  done: boolean;
  personId: string | null;
  cardId: string;
  code: string | null;
  client: JbClient | null;
}

export const ACTIVITY = { Created: 0, Moved: 1, Ticked: 2, Comment: 3, Edited: 4, People: 5, Archived: 6, Deleted: 7 } as const;
export type JbActivityKind = (typeof ACTIVITY)[keyof typeof ACTIVITY];

export interface JbLogRow {
  id: string;
  at: string;
  personId: string | null;
  personName: string | null;
  kind: JbActivityKind;
  text: string;
  cardId: string | null;
  cardLabel: string;
  clientColor: string | null;
}

export interface JbLogQuery {
  person?: string;
  kind?: JbActivityKind;
  from?: string;
  q?: string;
}

export interface JbAdminList {
  id: string;
  name: string;
  personId: string | null;
  personName: string | null;
  sortOrder: number;
  archived: boolean;
  cards: number;
}

export interface JbListWrite {
  name: string;
  personId: string | null;
}

export interface JbBellItem {
  id: string;
  kind: JbNotifyKind;
  cardId: string;
  cardLabel: string;
  client: JbClient | null;
  actorId: string | null;
  text: string;
  commentId: string | null;
  quote: string | null;
  createdAt: string;
  read: boolean;
}

export interface JbBell {
  unreadMentions: number;
  unreadAll: number;
  items: JbBellItem[];
}

export interface JbNotifySetting {
  kind: JbNotifyKind;
  bell: boolean;
  email: boolean;
}

export interface JbTemplateStep {
  id: string;
  text: string;
  gapDays: number;
}

export interface JbTemplate {
  id: string;
  name: string;
  savedBy: string | null;
  steps: JbTemplateStep[];
}

export interface JbTemplateWrite {
  name: string;
  steps: { text: string; gapDays: number }[];
}

export interface JbStepResult {
  steps: JbStep[];
  shift: JbShiftPrompt | null;
  move: JbMovePrompt | null;
}

export interface JbReaction {
  emoji: string;
  personIds: string[];
}

export interface JbComment {
  id: string;
  personId: string | null;
  authorName: string | null;
  body: string;
  mentionIds: string[];
  createdAt: string;
  editedAt: string | null;
  reactions: JbReaction[];
  attachments: JbLink[];
}

export interface JbCardActivity {
  id: string;
  at: string;
  personId: string | null;
  text: string;
}

export interface JbFeed {
  comments: JbComment[];
  activity: JbCardActivity[];
}

export interface JbTag {
  name: string;
  cards: number;
}

export interface JbJobOption {
  id: string;
  code: string;
  title: string;
  client: JbClient;
  linked: boolean;
}

export interface JbFinanceRow {
  task: string;
  quoted: number | null;
  used: number;
}

export interface JbFinancials {
  job: JbJobRef;
  rows: JbFinanceRow[];
  quoteNumber: string | null;
  poNumber: string | null;
  invoiceNumber: string | null;
}

export interface JbDueStep {
  id: string;
  text: string;
  dueDate: string;
  cardId: string;
  code: string | null;
  cardTitle: string;
  client: JbClient | null;
}

export interface JbMe {
  due: JbDueStep[];
  inMyList: JbTile[];
  myStepsElsewhere: JbTile[];
  following: JbTile[];
}

export interface JbFile {
  name: string;
  url: string;
  isFolder: boolean;
  size: number;
  lastModified: string | null;
}

export interface JbFolder {
  url: string;
  path: string;
  items: JbFile[];
}

export interface JbStepWrite {
  text: string;
  personId: string | null;
  dueDate: string | null;
}

export interface JbCardEdit {
  title: string;
  description: string;
  clientId: string | null;
}

export interface JbCommentWrite {
  body: string;
  mentionIds: string[];
  attachments: { title: string; url: string }[];
}

const card = (id: string) => `/jb/cards/${id}`;

export const getBoard = () => apiFetch<JbBoard>('/jb/board');
export const searchCards = (q: string) =>
  apiFetch<{ cards: JbTile[] }>(`/jb/search?q=${encodeURIComponent(q)}`).then((r) => r.cards);
export const setLook = (look: JbLook) => apiFetch<void>('/jb/me/look', { method: 'PUT', body: { look } });
export const getMe = () => apiFetch<JbMe>('/jb/me');
export const getTags = () => apiFetch<{ tags: JbTag[] }>('/jb/tags').then((r) => r.tags);
export const getClients = () => apiFetch<{ clients: JbClient[] }>('/jb/clients').then((r) => r.clients);
export const findJobs = (q: string) =>
  apiFetch<{ jobs: JbJobOption[] }>(`/jb/jobs?q=${encodeURIComponent(q)}`).then((r) => r.jobs);

export const getCard = (id: string) => apiFetch<JbCard>(card(id));
export const createCard = (listId: string, title: string) =>
  apiFetch<JbCard>('/jb/cards', { method: 'POST', body: { listId, title } });
export const editCard = (id: string, body: JbCardEdit) => apiFetch<JbCard>(card(id), { method: 'PUT', body });
export const moveCard = (id: string, listId: string, index: number) =>
  apiFetch<void>(`${card(id)}/position`, { method: 'PUT', body: { listId, index } });
export const archiveCard = (id: string, archived: boolean) =>
  apiFetch<void>(`${card(id)}/archived`, { method: 'PUT', body: { archived } });
export const deleteCard = (id: string) => apiFetch<void>(card(id), { method: 'DELETE' });
export interface JbDeletedCard {
  id: string;
  code: string | null;
  title: string;
  listName: string;
  deletedAt: string;
  deletedBy: string | null;
}
export const getDeletedCards = () => apiFetch<{ cards: JbDeletedCard[] }>('/jb/deleted-cards').then((r) => r.cards);
export const restoreCard = (id: string) => apiFetch<void>(`/jb/deleted-cards/${id}/restore`, { method: 'PUT' });
export const markSeen = (id: string) => apiFetch<void>(`${card(id)}/seen`, { method: 'PUT' });

export const addStep = (cardId: string, body: JbStepWrite) =>
  apiFetch<JbStepResult>(`${card(cardId)}/steps`, { method: 'POST', body });
export const updateStep = (id: string, body: JbStepWrite) =>
  apiFetch<JbStepResult>(`/jb/steps/${id}`, { method: 'PUT', body });
export const tickStep = (id: string, done: boolean) =>
  apiFetch<JbStepResult>(`/jb/steps/${id}/done`, { method: 'PUT', body: { done } });
export const shiftLater = (id: string, days: number) =>
  apiFetch<JbStepResult>(`/jb/steps/${id}/shift-later`, { method: 'POST', body: { days } });
export const deleteStep = (id: string) => apiFetch<JbStepResult>(`/jb/steps/${id}`, { method: 'DELETE' });
export const reorderSteps = (cardId: string, ids: string[]) =>
  apiFetch<JbStepResult>(`${card(cardId)}/steps/order`, { method: 'PUT', body: { ids } });

export const getFeed = (cardId: string) => apiFetch<JbFeed>(`${card(cardId)}/feed`);
export const addComment = (cardId: string, body: JbCommentWrite) =>
  apiFetch<JbComment>(`${card(cardId)}/comments`, { method: 'POST', body });
export const editComment = (id: string, body: JbCommentWrite) =>
  apiFetch<JbComment>(`/jb/comments/${id}`, { method: 'PUT', body });
export const deleteComment = (id: string) => apiFetch<void>(`/jb/comments/${id}`, { method: 'DELETE' });
export const reactToComment = (id: string, emoji: string) =>
  apiFetch<JbComment>(`/jb/comments/${id}/reaction`, { method: 'PUT', body: { emoji } });

export const addTag = (cardId: string, name: string) =>
  apiFetch<{ tags: string[] }>(`${card(cardId)}/tags`, { method: 'POST', body: { name } });
export const removeTag = (cardId: string, name: string) =>
  apiFetch<{ tags: string[] }>(`${card(cardId)}/tags/remove`, { method: 'POST', body: { name } });

export const linkJob = (cardId: string, jobId: string | null) =>
  apiFetch<void>(`${card(cardId)}/job`, { method: 'PUT', body: { jobId } });
export const setShowOnSchedule = (cardId: string, on: boolean) =>
  apiFetch<void>(`${card(cardId)}/schedule`, { method: 'PUT', body: { on } });
export const setPrivate = (cardId: string, on: boolean) =>
  apiFetch<void>(`${card(cardId)}/private`, { method: 'PUT', body: { on } });
export const addAccess = (cardId: string, personId: string) =>
  apiFetch<void>(`${card(cardId)}/access`, { method: 'POST', body: { personId } });
export const removeAccess = (cardId: string, personId: string) =>
  apiFetch<void>(`${card(cardId)}/access/${personId}`, { method: 'DELETE' });
export const addFollower = (cardId: string, personId: string) =>
  apiFetch<void>(`${card(cardId)}/followers`, { method: 'POST', body: { personId } });
export const removeFollower = (cardId: string, personId: string) =>
  apiFetch<void>(`${card(cardId)}/followers/${personId}`, { method: 'DELETE' });
export const addMirror = (cardId: string, listId: string) =>
  apiFetch<void>(`${card(cardId)}/mirrors`, { method: 'POST', body: { listId } });
export const removeMirror = (cardId: string, listId: string) =>
  apiFetch<void>(`${card(cardId)}/mirrors/${listId}`, { method: 'DELETE' });
export const addLink = (cardId: string, title: string, url: string) =>
  apiFetch<void>(`${card(cardId)}/links`, { method: 'POST', body: { title, url } });
export const removeLink = (cardId: string, linkId: string) =>
  apiFetch<void>(`${card(cardId)}/links/${linkId}`, { method: 'DELETE' });
export const getFinancials = (cardId: string) => apiFetch<JbFinancials>(`${card(cardId)}/financials`);
export const getFolder = (cardId: string, path?: string) =>
  apiFetch<JbFolder>(`${card(cardId)}/folder${path ? `?path=${encodeURIComponent(path)}` : ''}`);

export const createFolder = (cardId: string) => apiFetch<JbFolder>(`${card(cardId)}/folder`, { method: 'POST' });

export const getTemplates = () => apiFetch<{ templates: JbTemplate[] }>('/jb/templates').then((r) => r.templates);
export const saveTemplateFromCard = (cardId: string, name: string) =>
  apiFetch<JbTemplate>(`${card(cardId)}/save-template`, { method: 'POST', body: { name } });
export const applyTemplate = (cardId: string, templateId: string, startDate: string) =>
  apiFetch<JbStepResult>(`${card(cardId)}/apply-template`, { method: 'POST', body: { templateId, startDate } });
export const createTemplate = (body: JbTemplateWrite) => apiFetch<JbTemplate>('/jb/templates', { method: 'POST', body });
export const updateTemplate = (id: string, body: JbTemplateWrite) =>
  apiFetch<JbTemplate>(`/jb/templates/${id}`, { method: 'PUT', body });
export const deleteTemplate = (id: string) => apiFetch<void>(`/jb/templates/${id}`, { method: 'DELETE' });

export const getBell = () => apiFetch<JbBell>('/jb/notifications');
export const readAllNotifications = () => apiFetch<void>('/jb/notifications/read', { method: 'PUT' });
export const readNotification = (id: string) => apiFetch<void>(`/jb/notifications/${id}/read`, { method: 'PUT' });
export const getNotifySettings = () =>
  apiFetch<{ settings: JbNotifySetting[] }>('/jb/me/notify-settings').then((r) => r.settings);
export const saveNotifySettings = (settings: JbNotifySetting[]) =>
  apiFetch<{ settings: JbNotifySetting[] }>('/jb/me/notify-settings', { method: 'PUT', body: { settings } }).then((r) => r.settings);

export const getCalendar = (from: string, to: string, people: string[]) => {
  const q = new URLSearchParams({ from, to });
  if (people.length) q.set('people', people.join(','));
  return apiFetch<{ steps: JbCalendarStep[] }>(`/jb/calendar?${q}`).then((r) => r.steps);
};
export const getCalendarFeed = () => apiFetch<{ url: string }>('/jb/me/calendar-feed').then((r) => r.url);

export const getActivity = (query: JbLogQuery, cursor: string | null) => {
  const q = new URLSearchParams();
  if (query.person) q.set('person', query.person);
  if (query.kind !== undefined) q.set('kind', String(query.kind));
  if (query.from) q.set('from', query.from);
  if (query.q) q.set('q', query.q);
  if (cursor) q.set('cursor', cursor);
  return apiFetch<{ rows: JbLogRow[]; next: string | null }>(`/jb/admin/activity?${q}`);
};

export const getAdminLists = () => apiFetch<{ lists: JbAdminList[] }>('/jb/admin/lists').then((r) => r.lists);
export const createList = (data: JbListWrite) => apiFetch<JbAdminList>('/jb/admin/lists', { method: 'POST', body: data });
export const updateList = (id: string, data: JbListWrite) => apiFetch<JbAdminList>(`/jb/admin/lists/${id}`, { method: 'PUT', body: data });
export const setListArchived = (id: string, archived: boolean) =>
  apiFetch<void>(`/jb/admin/lists/${id}/archived`, { method: 'PUT', body: { archived } });
export const reorderLists = (ids: string[]) => apiFetch<void>('/jb/admin/lists/order', { method: 'PUT', body: { ids } });

export interface JbListDraft extends JbListWrite {
  key: string;
  id: string | null;
  archived: boolean;
  was: JbAdminList | null;
}

export const saveLists = async (drafts: JbListDraft[]) => {
  const ids = new Map<string, string>();
  for (const row of drafts) {
    const data = { name: row.name, personId: row.personId };
    if (!row.id) {
      ids.set(row.key, (await createList(data)).id);
      continue;
    }
    ids.set(row.key, row.id);
    if (row.was && (row.was.name !== row.name || row.was.personId !== row.personId)) await updateList(row.id, data);
    if (row.was && row.was.archived !== row.archived) await setListArchived(row.id, row.archived);
  }
  const active = drafts.filter((r) => !r.archived).map((r) => ids.get(r.key)!);
  if (active.length) await reorderLists(active);
  return getAdminLists();
};

export const exportBoard = (format: 'csv' | 'json', date: string) =>
  apiDownload(`/jb/admin/export.${format}`, `job-board-${date}.${format}`);
