// GenRank.com API v2에서 새로 잰 답을 받아 온다. 이 사이트가 GenRank.com으로 보내는 요청은 모두 genrankUrl이 만든 주소로만 간다
//   GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko             가장 최근에 잰 주
//   GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko&week={주}    그 주
// 키는 서버의 환경 변수 GENRANK_API_KEY에서만 읽는다. 받은 글은 세는 데만 쓰고 버린다
import { APPS, ENDED, LAST, SOON, TOPICS, WEEKS, type Ai, type AppId, type Soon, type Topic } from './facts.ts';
import { aiOf, body, judge } from './judge.mjs';
import { KNOWN_DEAD, check, find, plain } from './check.ts';

export function genrankUrl(slug: string, week?: string) { return `${base()}/questions/${slug}/results?language=ko${week ? `&week=${week}` : ''}`; }
// 검사할 때만 이 컴퓨터의 가짜 서버로 바꿀 수 있다. 다른 주소로는 키가 나가지 않는다
const base = () => (/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.GENRANK_API_BASE ?? '') ? process.env.GENRANK_API_BASE! : 'https://www.genrank.com/api/v2');
type Answer = { model_id: string; response_text: string };
export type Result = { week_start: string; responses: Answer[]; at?: number }; // at: GenRank.com이 이 답을 보낸 때

const okWeek = (w: unknown, now: number): w is string => typeof w === 'string' && /^\d{4}-\d\d-\d\d$/.test(w) && !Number.isNaN(Date.parse(w)) && Date.parse(w) - now < 14 * 864e5;
export function clean(d: unknown, now = Date.now()): Result | null {
  const r = d as Partial<Result> | null; if (!r || !okWeek(r.week_start, now) || !Array.isArray(r.responses)) return null;
  const responses = r.responses.filter(x => x && typeof x.response_text === 'string' && x.response_text && aiOf(String(x.model_id)));
  return responses.length >= 3 ? { week_start: r.week_start, responses } : null; // 답이 너무 적게 온 주는 믿지 않는다
}
const rest = new Map<string, number>(); // 받지 못한 질문은 1분 쉬었다가 다시 묻는다
export async function ask(slug: string, week?: string): Promise<Result | null> {
  const key = process.env.GENRANK_API_KEY, id = `${slug} ${week ?? ''}`; if (!key || (rest.get(id) ?? 0) > Date.now()) return null; rest.delete(id); const fail = () => { rest.set(id, Date.now() + 6e4); return null; };
  try {
    // 최근 주는 6시간마다, 지난 주는 일주일마다 다시 묻는다. 질문이 7개라 하루 30번쯤 부른다(하루 한도 1,000번)
    const r = await fetch(genrankUrl(slug, week), { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(7000), next: { revalidate: week ? 7 * 86400 : 6 * 3600 } } as RequestInit);
    const d = r.ok ? clean(await r.json()) : null, at = Date.parse(r.headers.get('date') ?? ''); return d && (!week || d.week_start === week) ? { ...d, at: at || undefined } : fail();
  } catch { return fail(); }
}
const ORDER = 'cgovnbmp', next = (w: string) => new Date(Date.parse(w) + 7 * 864e5).toISOString().slice(0, 10);
// 새 주의 답을 원래 표 뒤에 이어 붙인다. 지난 7주를 셀 때와 같은 규칙(lib/judge.mjs)으로 센다
const namesOf = (id: AppId) => [APPS[id].n, ...APPS[id].as], othersOf = (id: AppId) => (Object.keys(APPS) as AppId[]).filter(x => x !== id).flatMap(namesOf);
export function addWeek(t: Topic, d: Result, auto = 1): Topic {
  const R = [...d.responses].sort((a, b) => ORDER.indexOf(aiOf(a.model_id)!) - ORDER.indexOf(aiOf(b.model_id)!)), ai = R.map(r => aiOf(r.model_id) as Ai), text = R.map(r => body(r.response_text));
  const seen = Object.fromEntries(Object.entries(t.seen).map(([id, L]) => [id, [...L!, R.map(r => judge(r.response_text, namesOf(id as AppId), othersOf(id as AppId))).join('')]]));
  // 그 주제에 나온 적 있는 앱만 센다. '유튜브 뮤직' 속 '유튜브'나 다른 주제의 서비스 이름이 섞이지 않게
  const said = text.map(s => check(s).marks.map(m => m.id)), ids = [...new Set([...TOPICS.find(x => x.k === t.k)!.apps.map(a => a.id), ...(Object.keys(t.seen) as AppId[])])];
  const apps = ids.flatMap(id => {
    const dead = ENDED.some(e => e.id === id), own = APPS[id].own, ais = ai.filter((_, i) => (dead ? 'rw'.includes(judge(R[i].response_text, namesOf(id), othersOf(id))) : said[i].includes(id) || (own && find(text[i], own).length > 0)));
    return ais.length ? [{ id, ais }] : [];
  }).sort((a, b) => b.ais.length - a.ais.length);
  return { ...t, auto: (t.auto ?? 0) + auto || undefined, weeks: [...t.weeks, d.week_start], ais: [...t.ais, ai.join('')], seen, apps: apps.length >= 4 ? apps : t.apps };
}
// 저장한 표에서 마지막 주를 뗀 것. 그 자리는 API에서 받은 답으로 다시 채운다
export const before = (t: Topic): Topic => ({ ...t, weeks: t.weeks.slice(0, -1), ais: t.ais.slice(0, -1), seen: Object.fromEntries(Object.entries(t.seen).map(([id, L]) => [id, L!.slice(0, -1)])) });
// 끝나는 날이 정해진 앱을 이번 주에는 몇 곳이 추천했는지
export function countSoon(d: Result): Soon {
  const e = KNOWN_DEAD.find(e => e.id === SOON.id)!, R = [...d.responses].sort((a, b) => ORDER.indexOf(aiOf(a.model_id)!) - ORDER.indexOf(aiOf(b.model_id)!));
  return { ...SOON, week: d.week_start, ais: R.map(r => aiOf(r.model_id)).join(''), seen: R.map(r => judge(r.response_text, [e.n, ...e.as])).join('') };
}
export type Fresh = { topics: Topic[]; soon: Soon; checkedAt?: string }; // checkedAt이 없으면 이번에는 새로 받지 못해 받아 둔 값을 쓴 것이다
export async function fresh(now = new Date()): Promise<Fresh> {
  const late = ask(SOON.slug), when: number[] = [], got = await Promise.all(TOPICS.map(async t => {
    const top = await ask(t.slug); if (!top) return null; when.push(top.at ?? now.getTime()); if (top.week_start < LAST) return t; if (top.week_start === LAST) return addWeek(before(t), top, 0); // 새 주가 없어도 첫 화면의 개수와 마지막 주는 방금 받은 답에서 다시 센다
    const gap: string[] = []; for (let w = next(LAST); w < top.week_start && gap.length < 12; w = next(w)) gap.push(w);
    const mid = await Promise.all(gap.map(w => ask(t.slug, w))); return [...mid.filter(x => x !== null), top].reduce((x, d) => addWeek(x, d), t);
  }));
  // 질문 하나라도 못 받으면 주가 서로 어긋나므로, 모두 받아 둔 값으로 보여 준다
  const all = got.every(x => x !== null) && new Set(got.map(t => t!.weeks.join())).size === 1;
  const s = await late;
  return { soon: s ? countSoon(s) : SOON, topics: all ? (got as Topic[]) : TOPICS, checkedAt: all ? kst(new Date(Math.min(...when))).at : undefined };
}
export const kst = (d: Date) => { const s = new Date(d.getTime() + 9 * 36e5).toISOString(); return { today: s.slice(0, 10), at: `${Number(s.slice(5, 7))}월 ${Number(s.slice(8, 10))}일 ${Number(s.slice(11, 13))}시` }; };
export { WEEKS };

// 이번 주 답에서 그 앱을 어떻게 말했는지. 답은 GenRank.com에서 바로 받고, 45자까지만 짧게 옮긴다
export type Said = { k: Topic['k']; week: string; rows: { ai: Ai; m: 'r' | 't' | 'w' | '0'; text: string }[] };
export const NAME_ONLY = '이름만 적었어요';
export function sayOf(text: string, names: string[]) {
  const s = body(text), at = find(s, names)[0]; if (!at) return '';
  const back = (x: string) => { const i = s.lastIndexOf(x, at[0] - 1); return at[0] && i >= 0 ? i + x.length : 0; }, tidy = (x: string) => plain(x).replace(/^\d+[.)]\s*/, '').replace(/[*]/g, '').replace(/\[강조[^\]]*\]/g, '').replace(/\n\s*(?:[-*•]\s+)?/g, ' ').replace(/ ?\|+ ?/g, ', ').replace(/\s+/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '');
  let from = Math.max(back('\n'), back('. '), back('|')), cut = ''; if (at[0] - from > 24) { from = at[0]; cut = '…'; } // 이름이 문장 뒤쪽에 있으면 이름부터 옮긴다
  const t = tidy(s.slice(from, at[1] + 220).split(/\n#/)[0]), end = t.search(/[.!?](?:\s|$)/), few = (x: string) => x.replace(/\([^)]*\)/g, '').split(/[^\p{L}\p{N}.]+/u).filter(Boolean).length < 4 && x.length < 34 && !/[요다]$/.test(x);
  const one = (cut + (end >= 12 && end < 45 && !few(t.slice(0, end)) ? t.slice(0, end) : t)).replace(/^(…?[^()]{1,9})\)/, '$1'); // 이름만 있는 줄이면 그 뒤까지 옮긴다
  if (few(one) && /[/,]|^[^:]*$/.test(one)) return NAME_ONLY;
  return one.length <= 45 ? one : `${one.slice(0, 44).replace(/\s+\S*$/, '')}…`;
}
export async function saidNow(id: AppId): Promise<Said[] | null> {
  const mine = TOPICS.filter(t => id in t.seen || t.apps.some(a => a.id === id)), got = await Promise.all(mine.map(t => ask(t.slug))); if (!mine.length || got.some(d => !d)) return null;
  const dead = ENDED.some(e => e.id === id);
  return mine.map((t, i) => ({ k: t.k, week: got[i]!.week_start, rows: [...got[i]!.responses].sort((a, b) => ORDER.indexOf(aiOf(a.model_id)!) - ORDER.indexOf(aiOf(b.model_id)!)).map(r => { const text = sayOf(r.response_text, [...namesOf(id), ...(APPS[id].own ?? [])]); return { ai: aiOf(r.model_id) as Ai, m: dead ? judge(r.response_text, namesOf(id), othersOf(id)) : text ? 'r' as const : '0' as const, text }; }) }));
}
