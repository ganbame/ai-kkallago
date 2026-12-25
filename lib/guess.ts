// 끝난 앱을 어느 AI가 추천할지 맞히기. 다음 주를 골라 두면 GenRank.com에 새 주가 나왔을 때 채점한다
//   고른 것은 이 브라우저에만 저장한다. 추천으로 보는 기준은 사이트의 다른 숫자와 같다(lib/judge.mjs의 'r')
import { LAST, endedOf, isOver, type Ai, type AppId, type Mark, type Topic, type TopicKey } from './facts.ts';

export type Saved = { base: string; id: AppId; ais: string; picks: string; seen?: boolean }; // base: 고를 때 가장 새 주
export type Store = { tried?: boolean; now?: Saved; hit: number; all: number }; // hit, all: 지난 채점까지 맞힌 수와 맞혀 본 수
const KEY = 'kkallago.guess', NONE: Store = { hit: 0, all: 0 };
// 주마다 한 앱씩 돌아가며 묻는다
export const ROUND: { id: AppId; k: TopicKey }[] = [{ id: 'balaan', k: 'luxury' }, { id: 'audioclip', k: 'books' }, { id: 'googlepod', k: 'podcasts' }];
const LAST_AT_START = '2026-12-20'; // 맞히기를 시작할 때 가장 새 주
const WEEK = 7 * 864e5, plus = (w: string, d: number) => new Date(Date.parse(w) + d * 864e5).toISOString().slice(0, 10);
export const nextWeek = (w: string) => plus(w, 7);
export const roundOf = (week: string) => { const n = Math.round((Date.parse(week) - Date.parse(nextWeek(LAST_AT_START))) / WEEK), L = ROUND.length; return ROUND[((n % L) + L) % L]; };
const isWeek = (w: unknown): w is string => typeof w === 'string' && /^\d{4}-\d\d-\d\d$/.test(w) && !Number.isNaN(Date.parse(w)), letters = (s: unknown): s is string => typeof s === 'string' && /^[cgovnbmp]{0,8}$/.test(s), count = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 ? (n as number) : 0);
export function read(s: string | null): Store {
  try {
    const d = JSON.parse(s ?? '{}') ?? {}, n = d.now, ok = n && isWeek(n.base) && ROUND.some(r => r.id === n.id) && letters(n.ais) && n.ais && letters(n.picks), all = count(d.all);
    return { tried: d.tried === true || ok || undefined, now: ok ? { base: n.base, id: n.id, ais: n.ais, picks: n.picks, seen: n.seen === true || undefined } : undefined, hit: Math.min(count(d.hit), all), all };
  } catch { return NONE; }
}
export const load = () => { try { return read(localStorage.getItem(KEY)); } catch { return NONE; } };
export const save = (s: Store) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장이 막힌 창에서는 이번에만 쓴다 */ } };

export const topicOfRound = (id: AppId, T: Topic[]) => T.find(t => t.k === ROUND.find(r => r.id === id)!.k)!;
// 한 주의 답에서 AI마다 그 앱을 어떻게 말했는지
export function marksIn(t: Topic, id: AppId, week: string): Partial<Record<Ai, Mark>> {
  const i = t.weeks.indexOf(week), s = i < 0 ? '' : t.seen[id]?.[i] ?? ''; return Object.fromEntries([...s].map((m, j) => [t.ais[i][j], m]));
}
// 그 주 앞까지 몇 주를 재서 몇 번 추천했는지. 고르는 사람에게 주는 단서
export function past(t: Topic, id: AppId, ai: Ai, until: string) {
  const L = t.weeks.filter(w => w < until).map(w => marksIn(t, id, w)[ai]).filter(m => m !== undefined); return { n: L.length, r: L.filter(m => m === 'r').length };
}
// 고른 뒤 처음 나온 주로 채점한다. 그 주에 재지 않은 AI는 세지 않는다
export function grade(ais: string, picks: string, t: Topic, id: AppId, week: string) {
  const M = marksIn(t, id, week), rows = ([...ais] as Ai[]).map(ai => ({ ai, pick: picks.includes(ai), m: M[ai], ok: M[ai] === undefined ? null : (M[ai] === 'r') === picks.includes(ai) }));
  return { week, rows, all: rows.filter(r => r.ok !== null).length, hit: rows.filter(r => r.ok).length };
}
export const resultWeek = (s: Saved, t: Topic) => t.weeks.find(w => w > s.base);
export const nameOf = (id: AppId, today: string) => { const e = endedOf(id)!; return { n: e.n, how: isOver(e, today) ? (e.kind === '파산' ? '파산한' : '끝난') : '곧 끝나는' }; };

// 고른 것을 캘린더 파일의 주소에 담는다. 다른 브라우저로 열거나 저장한 값이 지워져도 채점할 수 있다
export const pack = (s: Saved) => [s.base, s.id, s.ais, s.picks].join('.');
export function unpack(v?: string | null) { const [base, id, ais, picks] = (v ?? '').split('.'); return read(JSON.stringify({ now: { base, id, ais, picks } })).now; }
export const openDay = (week: string) => plus(week, 2); // 화면에 적는 날과 캘린더가 알리는 날은 같다
// 새 답이 나올 때쯤 다시 오라고 캘린더에 넣는 파일. 한 주가 시작한 날부터 2일 뒤 아침 9시에 알린다
export const remindable = (week: string) => isWeek(week) && week > LAST && (Date.parse(week) - Date.parse(LAST_AT_START)) % WEEK === 0 && Date.parse(week) - Date.parse(LAST) < 60 * WEEK;
export function reminder(week: string, url: string) {
  const d = (n: number) => plus(week, n).replaceAll('-', ''), { id } = roundOf(week), n = endedOf(id)!.n;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kkallago//KO', 'BEGIN:VEVENT', `UID:guess-${d(0)}@kkallago`, `DTSTAMP:${d(0)}T000000Z`, `DTSTART;VALUE=DATE:${d(2)}`, `DTEND;VALUE=DATE:${d(3)}`, `SUMMARY:어느 AI가 ${n} 앱을 추천했는지 보기`, `URL:${url}`, `DESCRIPTION:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:어느 AI가 ${n} 앱을 추천했는지 보기`, 'TRIGGER;RELATED=START:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
