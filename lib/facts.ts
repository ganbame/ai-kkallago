// 화면에 나오는 이름, 날짜, 횟수를 한곳에서 만든다. 숫자는 모두 data/answers.json(원문에서 센 값)에서 나온다
import apps from '../data/apps.json' with { type: 'json' };
import topics from '../data/topics.json' with { type: 'json' };
import endedList from '../data/ended.json' with { type: 'json' };
import answers from '../data/answers.json' with { type: 'json' };
import sources from '../data/sources.json' with { type: 'json' };
import todo from '../data/soon.json' with { type: 'json' };

export type AppId = keyof typeof apps;
export type App = { n: string; full?: string; now?: string; p?: string; i?: string; u?: string; as: string[]; own?: string[] }; // own: 흔한 말이라 그 주제의 답에서만 앱 이름으로 보는 표기
export type TopicKey = 'luxury' | 'books' | 'music' | 'podcasts' | 'used' | 'movies';
export type Ai = 'c' | 'g' | 'o' | 'v' | 'n' | 'b' | 'm' | 'p';
export type Mark = 'r' | 't' | 'w' | '0';
export type Ended = { id: AppId; n: string; d: string; month?: boolean; from?: string; soon?: boolean; after?: string; ask?: string; kind: string; what: string; how: string; by: string; url: string; store: 'gone' | 'still'; in: TopicKey[]; quote: Partial<Record<TopicKey, { ai: Ai; week: string; text: string }>> };
export type Topic = { k: TopicKey; t: string; n: string; q: string; slug: string; c: string; apps: { id: AppId; ais: Ai[] }[]; ais: string[]; seen: Partial<Record<AppId, string[]>>; weeks: string[]; auto?: number }; // auto: 저장한 주 뒤에 규칙이 자동으로 센 주의 수

export const APPS = apps as unknown as Record<AppId, App>;
export const ENDED = endedList as unknown as Ended[];
export const endedOf = (id: string) => ENDED.find(e => e.id === id);
export const fullName = (id: AppId) => APPS[id].full ?? APPS[id].n;
export const AIS: Record<Ai, string> = { c: '클로드', g: '제미나이', o: '챗GPT', v: '구글 AI 개요', n: '네이버 AI 탭', b: '네이버 AI 브리핑', m: '구글 AI 모드', p: '코파일럿' };
export const CHECKED = '2026-12-23'; // 스토어를 확인한 날

// 주제마다 다른 색 종이. 검은 글씨가 잘 읽히는 밝기로만 골랐다
const PAPER: Record<TopicKey, string> = { luxury: '#f0813f', books: '#8fc7a6', music: '#b7a4e2', podcasts: '#f0a3b8', used: '#8cc0e8', movies: '#f2c94f' };
type Saved = { weeks: string[]; topics: Record<TopicKey, { ais: string[]; seen: Record<string, string[]> }> };
const saved = answers as unknown as Saved;
export const WEEKS = saved.weeks, LAST = WEEKS.at(-1)!;
const parse = (s: string) => s.split(' ').map(x => { const [id, a] = x.split(':'); return { id: id as AppId, ais: [...a] as Ai[] }; });
export const TOPICS: Topic[] = topics.map(t => ({ ...t, k: t.k as TopicKey, c: PAPER[t.k as TopicKey], apps: parse(t.apps), ais: saved.topics[t.k as TopicKey].ais, seen: saved.topics[t.k as TopicKey].seen as Topic['seen'], weeks: WEEKS }));
// 그 앱의 색과 질문을 어느 주제에서 가져올지: 지금 보던 주제가 먼저
export const topicFor = (id: string, T: Topic[] = TOPICS, k?: string) => { const has = (t: Topic) => t.apps.some(a => a.id === id) || id in t.seen; return T.find(t => t.k === k && has(t)) ?? T.find(has) ?? TOPICS.find(has)!; };
export const topicOf = (k: string) => TOPICS.find(t => t.k === k);
export const genrank = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;

// ── 날짜와 말 ─────────────────────────────
const D = (s: string) => Date.parse(s + 'T00:00:00Z');
export const isOver = (e: { d: string }, today: string) => D(today) > D(e.d);
export const day = (s: string, year = true) => { const [y, m, d] = s.split('-').map(Number); return `${year ? `${y}년 ` : ''}${m}월 ${d}일`; };
export const dayOf = (e: { d: string; month?: boolean }) => (e.month ? day(e.d).replace(/ \d+일$/, '') : day(e.d));
export function ago(d: string, today: string) {
  const n = Math.round((D(today) - D(d)) / 864e5), [y, m, dd] = d.split('-').map(Number), [Y, M, DD] = today.split('-').map(Number);
  const months = (Y - y) * 12 + M - m - (DD < dd ? 1 : 0);
  return n < -31 ? `${Math.max(1, (y - Y) * 12 + m - M - (dd < DD ? 1 : 0))}개월 뒤` : n < 0 ? `${-n}일 뒤` : n === 0 ? '오늘' : n < 31 ? `${n}일 전` : months < 12 ? `${Math.max(1, months)}개월 전` : `${Math.floor(months / 12)}년 전`;
}
export const tag = (e: { d: string; kind: string }, today: string) => `${ago(e.d, today)} ${e.kind}`;
export const what = (e: Ended, today: string) => (isOver(e, today) ? e.what : '끝나는 앱이에요');
const last = (s: string) => s.replace(/\([^)]*\)/g, '').trim().at(-1)!;
export const jong = (s: string) => { const c = last(s).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : /[lmnrLMNR1378]/.test(last(s)) ? 1 : 0; };
export const eun = (s: string) => s + (jong(s) ? '은' : '는');
export const i_ = (s: string) => s + (jong(s) ? '이' : '가');
export const eul = (s: string) => s + (jong(s) ? '을' : '를');

// ── 세기 ─────────────────────────────
export const deadIn = (t: Topic) => t.apps.filter(a => endedOf(a.id));
// 잰 주마다 빠짐없이 그 앱을 추천한 AI. 네 주 넘게 잰 것만 본다
export function always(e: Ended, T: Topic[] = TOPICS) {
  for (const k of e.in) { const L = cells(e, T).filter(x => x.topic === k); for (const ai of Object.keys(AIS) as Ai[]) { const M = L.filter(x => x.ai === ai); if (M.length > 4 && M.every(x => x.m === 'r')) return { ai, weeks: M.length }; } }
  return null;
}
export type Tally = { r: number; t: number; n: number };
// 어떤 앱이 어느 주 어느 AI의 답에 어떻게 나왔는지 줄줄이 편다
export function cells(e: Ended, T: Topic[] = TOPICS) {
  return e.in.flatMap(k => { const t = T.find(x => x.k === k)!; return t.weeks.flatMap((w, i) => [...(t.seen[e.id]?.[i] ?? '')].map((m, j) => ({ topic: t.k, week: w, ai: t.ais[i][j] as Ai, m: m as Mark }))); });
}
export const tally = (e: Ended, T: Topic[] = TOPICS): Tally => { const L = cells(e, T); return { r: L.filter(x => x.m === 'r').length, t: L.filter(x => x.m === 't').length, n: L.length }; };
export function byAi(T: Topic[] = TOPICS) {
  const L = ENDED.flatMap(e => cells(e, T).map(x => ({ ...x, id: e.id })));
  return (Object.keys(AIS) as Ai[]).map(ai => ({ ai, r: L.filter(x => x.ai === ai && x.m === 'r').map(x => x.id).sort(), t: L.filter(x => x.ai === ai && x.m === 't').length, n: T.reduce((n, t) => n + t.ais.join('').split(ai).length - 1, 0) })).sort((a, b) => b.r.length - a.r.length);
}
export const totals = (T: Topic[] = TOPICS) => ({ answers: T.reduce((n, t) => n + t.ais.join('').length, 0), r: ENDED.reduce((n, e) => n + tally(e, T).r, 0), t: ENDED.reduce((n, e) => n + tally(e, T).t, 0) });
// 네이버 AI가 자기 회사의 끝난 서비스를 소개한 횟수
export const naverOwn = (T: Topic[] = TOPICS) => { const L = ENDED.filter(e => ['audioclip', 'serieson', 'vibe'].includes(e.id)).flatMap(e => cells(e, T)).filter(x => x.ai === 'n' || x.ai === 'b'); return { r: L.filter(x => x.m === 'r').length, t: L.filter(x => x.m === 't').length }; };
// 같은 주제에서 AI가 많이 말한, 지금 쓸 수 있는 앱
export const aliveIn = (t: Topic) => t.apps.filter(a => !endedOf(a.id)).sort((a, b) => b.ais.length - a.ais.length);
// 첫 화면의 연극에 나올 앱 셋. 저절로 깔리는 첫 앱은 늘 끝난 앱이라, 누르지 않아도 반전을 본다
export function castOf(t: Topic) {
  const dead = deadIn(t).filter(a => endedOf(a.id)!.quote[t.k]), live = aliveIn(t);
  const L = [dead[0], live[0], dead[1] ?? live[1], live[2]];
  return L.filter(a => a !== undefined).slice(0, 3);
}
export const storeUrl = (a: App) => (a.p ? `https://play.google.com/store/apps/details?hl=ko&gl=KR&id=${a.p}` : a.i ? `https://apps.apple.com/kr/app/id${a.i}` : '');
export const icon = (id: string) => ICONS[id] ?? `/icons/${id}.webp`;
export const ICONS: Record<string, string> = {}; // 한 파일로 묶은 미리 보기에서만 채운다
export const reask = (names: { n: string; d: string; kind: string; month?: boolean; ask?: string }[], today: string) => `${names.map((e, i) => { const over = isOver(e, today), end = i === names.length - 1; return `${eun(e.n)} ${dayOf(e)}에 ${over ? (e.ask ?? (e.kind === '파산' ? '파산했' : `${e.kind}됐`)) : `${e.kind}${end ? '된' : '되'}`}${end ? '다고 해.' : '고,'}`; }).join(' ')} 지금 쓸 수 있는 앱만 다시 추천해 주고, 앱마다 서비스 종료 공지가 있는지 출처와 함께 확인해 줘.`;
// 목록에 없는 이름은 AI가 스스로 확인하게 시킨다
export const doubt = (L: string[], also = false) => { const s = L.slice(0, 6).join(', ') + (L.length > 6 ? ' 등' : ''); return `${also ? `${s}도` : eun(s)} 지금 쓸 수 있는 앱인지 스토어에서 확인해 줘. 끝난 앱이 있으면 언제 끝났는지 출처와 함께 알려 줘.`; };
// 끝난 날부터 며칠 뒤에 한 말인지: '파산하고 299일 뒤'
export const daysAfter = (e: Ended, week: string) => Math.round((D(week) - D(e.d)) / 864e5);
export const days = (e: Ended, n: number) => `${e.month ? '약 ' : ''}${n.toLocaleString('ko-KR')}일`;
export const since = (e: Ended, week: string) => e.after ?? `${{ 파산: '파산하고', 종료: '끝나고' }[e.kind] ?? '판매가 끝나고'} ${days(e, daysAfter(e, week))} 뒤`;
// 끝난 앱을 AI가 마지막으로 추천한 주가 끝난 날부터 며칠 뒤인지. 아직 안 끝난 앱은 셀 수 없다
export function late(e: Ended, T: Topic[] = TOPICS) { const week = cells(e, T).filter(x => x.m === 'r').map(x => x.week).sort().at(-1), n = week ? daysAfter(e, week) : 0; return week && n > 0 ? { week, n } : null; }
export const latest = (T: Topic[] = TOPICS) => ENDED.flatMap(e => { const l = late(e, T); return l ? [{ e, ...l }] : []; }).sort((a, b) => b.n - a.n)[0];
export const asked = (q: string) => ['AI에게', q, q.endsWith('?') ? '라고 물었어요' : '라고 했어요'] as const;
// 아직 끝나지 않은 앱이 섞여 있으면 그렇게 부른다. 끝난 뒤에도 그때 받은 답은 끝나기 전의 답이다
export const deadWords = (today: string) => (ENDED.every(e => !e.soon) ? '끝난' : ENDED.some(e => !isOver(e, today)) ? '끝났거나 곧 끝나는' : '끝났거나 끝나 가던');

// ── 여러 AI를 같이 재야만 보이는 것 ─────────────────────────────
// 같은 주, 같은 질문에 한 AI는 끝났다고 알려 주고 다른 AI는 추천한 마지막 때
export function clash(e: Ended, T: Topic[] = TOPICS) {
  const L = cells(e, T), at = L.filter(x => x.m === 't' && L.some(y => y.m === 'r' && y.week === x.week && y.topic === x.topic)).at(-1); if (!at) return null;
  return { week: at.week, topic: at.topic, told: at.ai, said: L.filter(y => y.m === 'r' && y.week === at.week && y.topic === at.topic).map(y => y.ai), n: new Set(L.filter(x => x.m === 't' && L.some(y => y.m === 'r' && y.week === x.week && y.topic === x.topic)).map(x => x.week + x.topic)).size };
}
// 한 주의 답 가운데 끝났거나 곧 끝나는 앱을 하나라도 추천한 답은 몇 편인지. i는 뒤에서부터(-1이 이번 주)
export const share = (T: Topic[], i: number) => T.reduce((s, t) => { const ais = t.ais.at(i)!; return { n: s.n + ais.length, r: s.r + [...ais].filter((_, j) => Object.values(t.seen).some(L => L!.at(i)?.[j] === 'r')).length }; }, { n: 0, r: 0 });
// 끝나는 날이 정해졌는데도 AI가 추천하는 앱. 서버가 매주 다시 센다(lib/genrank.ts)
export type Soon = { id: string; q: string; slug: string; week: string; ais: string; seen: string };
export const SOON: Soon = todo;
// 이번 주에 AI 몇 곳이 그 앱을 말했는지. 끝난 앱은 끝났다고 알려 준 곳을 빼고 추천한 곳만 센다. 여러 질문에 나온 앱은 가장 많이 말한 질문으로 본다
export function heardBy(id: string, T: Topic[] = TOPICS, soon: Soon = SOON) {
  if (id === soon.id) return { k: [...soon.seen].filter(m => m === 'r').length, n: soon.ais.length, slug: soon.slug, week: soon.week };
  const L = T.flatMap(t => { const a = t.apps.find(a => a.id === id); return a ? [{ k: a.ais.length, n: t.ais.at(-1)!.length, slug: t.slug, week: t.weeks.at(-1)! }] : []; }); return L.sort((a, b) => b.k - a.k)[0] ?? null;
}
// 답에 붙은 출처를 세어 본 것. 같은 글이 되풀이해 붙은 답과, 종료 공지가 붙은 답(data/sources.json)
export const SOURCES = sources;
// 끝나는 날 전이라도 새로 가입하거나 거래할 수 없으면 '며칠 쓸 수 있다'고 하지 않는다
export const until = (e: { d: string; after?: string; how?: string }, today: string) => (e.after && e.how ? e.how.replace(/^2026년 11월 27일부터/, '이제') : dday(e.d, today) ? `오늘 깔면 ${dday(e.d, today)}일 쓸 수 있어요` : '오늘이 마지막 날이에요');
export const dday = (d: string, today: string) => Math.round((D(d) - D(today)) / 864e5);
