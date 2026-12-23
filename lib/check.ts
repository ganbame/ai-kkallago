// 붙여 넣은 AI 답에서 아는 앱 이름을 찾는다. 글은 브라우저 밖으로 나가지 않는다
import more from '../data/more-ended.json' with { type: 'json' };
import { APPS, ENDED, type AppId } from './facts.ts';
import { judge } from './judge.mjs';

export type Dead = { id: string; n: string; d: string; month?: boolean; kind: string; by: string; url: string; as: string[]; store?: 'gone' | 'still' };
export const KNOWN_DEAD: Dead[] = [...ENDED.map(e => ({ ...e, as: APPS[e.id].as })), ...(more as Dead[])];
export type Mark = { id: string; at: readonly (readonly [number, number])[] };
export type Found = { dead: (Dead & { told: boolean })[]; alive: AppId[]; marks: Mark[] };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 한글 이름 뒤에는 조사나 앱·뮤직 같은 말만 올 수 있다. '크림빵'의 크림이나 '당근주스'의 당근은 앱이 아니다
const TAIL = '(?=$|[^가-힣A-Za-z0-9]|앱|은|는|이|가|을|를|과|와|도|의|에|로|으로|랑|이랑|만|부터|까지|처럼|보다|이나|나|라|이라|입|예요|이에요|닷컴)';
export const find = (text: string, names: string[]) => {
  const re = new RegExp([...names].sort((a, b) => b.length - a.length).map(n => (/^[\x20-\x7e]+$/.test(n) ? `(?<![A-Za-z])${esc(n)}(?![A-Za-z])` : `(?<![가-힣A-Za-z])${esc(n)}${TAIL}`)).join('|'), /[가-힣]/.test(names.join('')) ? 'gi' : 'g');
  return [...text.matchAll(re)].map(m => [m.index, m.index + m[0].length] as const);
};
export function check(text: string): Found {
  const hits: Mark[] = [];
  for (const e of KNOWN_DEAD) { const at = find(text, [e.n, ...e.as]); if (at.length) hits.push({ id: e.id, at }); }
  for (const id of Object.keys(APPS) as AppId[]) { if (hits.some(h => h.id === id) || ENDED.some(e => e.id === id)) continue; const a = APPS[id], at = find(text, [a.n, ...a.as]); if (at.length) hits.push({ id, at }); }
  // '유튜브 뮤직' 안의 '유튜브'처럼 더 긴 이름 속에만 있는 이름은 뺀다
  const real = hits.filter(h => h.at.some(([a, b]) => !hits.some(o => o !== h && o.at.some(([c, d]) => c <= a && d >= b && d - c > b - a)))).sort((x, y) => x.at[0][0] - y.at[0][0]);
  return { marks: real, dead: real.flatMap(h => { const e = KNOWN_DEAD.find(e => e.id === h.id); return e ? [{ ...e, told: judge(text, [e.n, ...e.as]) === 't' }] : []; }), alive: real.flatMap(h => (h.id in APPS && !KNOWN_DEAD.some(e => e.id === h.id) ? [h.id as AppId] : [])) };
}
// 굵은 글씨 표시 같은 기호를 걷어 낸다
export const plain = (s: string) => s.replace(/\*\*|__|`|^#+\s*/gm, '').replace(/\[(\d+(?:,\s*)?)+\]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[ \t]+/g, ' ').trim();
export type Piece = { s: string; id?: string };
// 글을 앱 이름과 나머지로 나눈다. 글이 길면 앱 이름이 나온 문장만 남긴다
export function pieces(text: string, marks: Mark[], max = 190): Piece[][] {
  const at = marks.flatMap(m => m.at.map(([a, b]) => ({ a, b, id: m.id }))).sort((x, y) => x.a - y.a || y.b - x.b).filter((m, i, L) => !L.slice(0, i).some(o => o.b > m.a)), out: Piece[][] = []; let from = 0, used = 0;
  for (const m of [...text.matchAll(/[.!?](?=\s|$)|\n+|$/g)]) {
    const to = m.index + m[0].length, own = at.filter(x => x.a >= from && x.b <= to); if (text.slice(from, to).trim() && (text.length <= max || (own.length && used < max))) { let p = from; const L: Piece[] = []; for (const x of own) { if (x.a > p) L.push({ s: text.slice(p, x.a) }); L.push({ s: text.slice(x.a, x.b), id: x.id }); p = x.b; } L.push({ s: text.slice(p, to) }); out.push(L.filter(x => x.s)); used += to - from; } from = to;
  }
  return out;
}
// 직접 쓴 예시. 실제 AI 답을 옮긴 것이 아니다
export const SAMPLE = '오디오북은 밀리의 서재나 윌라로 시작해 보세요. 무료로 듣고 싶다면 오디오클립도 좋아요. 읽고 싶은 글은 포켓에 모아 두면 편하고, 해외 책은 스토리텔에 많아요.';
