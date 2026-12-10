import type { JbClient, JbList, JbPerson, JbTile } from '@/api/jobBoard';
import { addDays, fromIso, todayIso } from '@/lib/timesheets';

export const PURPLE = '#702f8f';
export const NO_CLIENT_COLOUR = '#5f636a';

const PEOPLE_COLOURS = ['#702f8f', '#b41e8c', '#1f5fa8', '#0f6e78', '#c2410c', '#1f7a4d', '#7a3fa8', '#0f7fa8'];
const LIST_COLOURS = ['#e8742f', '#702f8f', '#b41e8c', '#1f5fa8', '#0f7fa8', '#1f7a4d', '#c2410c', '#0f6e78', '#6b6f76'];

const hash = (text: string) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

export const personColour = (id: string) => PEOPLE_COLOURS[hash(id) % PEOPLE_COLOURS.length];

export const listColour = (index: number) => LIST_COLOURS[index % LIST_COLOURS.length];

export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export const clientColour = (client: JbClient | null) => client?.color || NO_CLIENT_COLOUR;

export const clientLogo = (client: JbClient | null) => (client ? initials(client.name) : 'PH');

export const clientName = (client: JbClient | null) => client?.name ?? 'No client';

export type DueKind = 'late' | 'soon' | 'ok';

export const dueKind = (iso: string, today = todayIso()): DueKind =>
  iso < today ? 'late' : iso <= addDays(today, 1) ? 'soon' : 'ok';

export const DUE_TONE: Record<DueKind, { bg: string; ink: string; border: string; word: string }> = {
  late: { bg: '#fbe4e1', ink: '#a32117', border: '#f3c6c0', word: 'Late' },
  soon: { bg: '#fff1cc', ink: '#7a4b00', border: '#f2d48a', word: 'Soon' },
  ok: { bg: '#ffffff', ink: '#4f5050', border: '#e7e6eb', word: '' },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const shortDate = (iso: string) => {
  const d = fromIso(iso.slice(0, 10));
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const longDate = (iso: string) => {
  const d = fromIso(iso.slice(0, 10));
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const dayDate = (iso: string) => `${DAYS[fromIso(iso.slice(0, 10)).getDay()]} ${shortDate(iso)}`;

export const localDate = (utc: string) => {
  const d = new Date(utc);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const clockTime = (utc: string) => {
  const d = new Date(utc);
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}${d.getHours() < 12 ? 'am' : 'pm'}`;
};

export const whenLabel = (utc: string) => {
  const d = new Date(utc);
  const today = new Date();
  return d.toDateString() === today.toDateString() ? clockTime(utc) : `${localDate(utc)}, ${clockTime(utc)}`;
};

export const alsoLabel = (list: JbList) =>
  /^with /i.test(list.name) ? `Also with ${list.name.slice(5)}` : `Also in ${list.name}`;

export const cardLabel = (card: { code: string | null; title: string }) =>
  card.code ? `${card.code} | ${card.title}` : card.title;

export const cardUrl = (cardId: string, commentId?: string) =>
  `${window.location.origin}/app/board?card=${cardId}${commentId ? `&comment=${commentId}` : ''}`;

export const tilesInList = (tiles: JbTile[], listId: string) => {
  const originals = tiles.filter((t) => t.listId === listId).sort((a, b) => a.sortOrder - b.sortOrder);
  const mirrors = tiles.filter((t) => t.listId !== listId && t.mirrorListIds.includes(listId));
  return [...originals, ...mirrors];
};

export const peopleById = (people: JbPerson[]) => new Map(people.map((p) => [p.id, p]));

export const pickable = (people: JbPerson[]) =>
  people.filter((p) => p.hasAccess || p.isContractor).sort((a, b) => a.name.localeCompare(b.name));
