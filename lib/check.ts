// 붙여 넣은 AI 답에서 아는 앱 이름을 찾는다. 글은 브라우저 밖으로 나가지 않는다
import more from '../data/more-ended.json' with { type: 'json' };
import { APPS, ENDED, type AppId } from './facts.ts';
import { judge } from './judge.mjs';
import { key, names } from './names.ts';

export type Dead = { id: string; n: string; d: string; month?: boolean; kind: string; by: string; url: string; as: string[]; store?: 'gone' | 'still'; ask?: string; m?: string[]; no?: string }; // m: 이름이 흔한 말이라 이 표기만 찾는다, no: 뒤에 이 말이 오면 다른 것이다
export const KNOWN_DEAD: Dead[] = [...ENDED.map(e => ({ ...e, as: APPS[e.id].as })), ...(more as Dead[])];
export type Mark = { id: string; at: readonly (readonly [number, number])[] };
export type Found = { dead: (Dead & { told: boolean })[]; alive: AppId[]; marks: Mark[]; rest: string[] }; // rest: 앱 이름 같지만 목록에 없는 말
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 한글 이름 뒤에는 조사나 앱·뮤직 같은 말만 올 수 있다. '크림빵'의 크림이나 '당근주스'의 당근은 앱이 아니다
const TAIL = '(?=$|[^가-힣A-Za-z0-9]|앱|은|는|이|가|을|를|과|와|도|의|에|로|으로|랑|이랑|만|부터|까지|처럼|보다|이나|나|라|이라|입|예요|이에요|닷컴)';
export const find = (text: string, names: string[]) => {
  const re = new RegExp([...names].sort((a, b) => b.length - a.length).map(n => (/^[\x20-\x7e]+$/.test(n) ? `(?<![A-Za-z])${esc(n)}(?![A-Za-z])` : `(?<![가-힣A-Za-z])${esc(n)}${TAIL}`)).join('|'), /[가-힣]/.test(names.join('')) ? 'gi' : 'g');
  return [...text.matchAll(re)].map(m => [m.index, m.index + m[0].length] as const);
};
const deadNames = (e: Dead) => e.m ?? [e.n, ...e.as];
const EVERY = [...KNOWN_DEAD.flatMap(deadNames), ...Object.values(APPS).flatMap(a => [a.n, a.full, a.now, ...a.as])].filter(x => x !== undefined), isKnown = (s: string) => find(s, EVERY).length > 0;
// text는 화면에 펼칠 글, rich는 제목과 굵은 글씨 표시가 남아 있는 원래 글
export function check(text: string, rich = text): Found {
  const hits: Mark[] = [];
  for (const e of KNOWN_DEAD) { const at = find(text, deadNames(e)).filter(([, b]) => !e.no || !new RegExp(`^(?:${e.no})`).test(text.slice(b))); if (at.length) hits.push({ id: e.id, at }); }
  for (const id of Object.keys(APPS) as AppId[]) { if (hits.some(h => h.id === id) || ENDED.some(e => e.id === id)) continue; const a = APPS[id], at = find(text, [a.n, ...a.as]); if (at.length) hits.push({ id, at }); }
  // '유튜브 뮤직' 안의 '유튜브'처럼 더 긴 이름 속에만 있는 이름은 뺀다
  const real = hits.filter(h => h.at.some(([a, b]) => !hits.some(o => o !== h && o.at.some(([c, d]) => c <= a && d >= b && d - c > b - a)))).sort((x, y) => x.at[0][0] - y.at[0][0]);
  return { marks: real, dead: real.flatMap(h => { const e = KNOWN_DEAD.find(e => e.id === h.id); return e ? [{ ...e, told: judge(text, deadNames(e), EVERY) === 't' }] : []; }), alive: real.flatMap(h => (h.id in APPS && !KNOWN_DEAD.some(e => e.id === h.id) ? [h.id as AppId] : [])), rest: names(rich, isKnown).filter(n => !real.some(h => h.at.some(([a, b]) => key(text.slice(a, b)) === key(n)))).slice(0, 12) };
}
// 굵은 글씨나 목록 표시 같은 기호를 걷어 낸다
// 웹 화면에서 복사한 글에는 표시 기호 대신 태그가 딸려 온다. 이름을 고를 때 쓰려고 제목, 굵은 글씨, 목록, 표만 기호로 바꾼다
export function fromHtml(html: string) {
  const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,style').forEach(x => x.remove());
  const go = (n: Node): string => {
    if (n.nodeType === 3) return n.textContent!.replace(/\s+/g, ' '); const el = n as HTMLElement, t = [...el.childNodes].map(go).join(''), g = el.tagName;
    if (/^H[1-6]$/.test(g)) return `\n## ${t.replace(/\*\*/g, '').trim()}\n`; if (/^(B|STRONG)$/.test(g)) return t.trim() ? `**${t.trim()}** ` : t; if (g === 'LI') return `\n${el.parentElement?.tagName === 'OL' ? '1.' : '-'} ${t.trim()}\n`;
    if (g === 'TR') return `\n| ${[...el.children].map(c => go(c).trim().replace(/\n+/g, ' ')).join(' | ')} |\n`; return /^(P|DIV|UL|OL|TABLE|SECTION|ARTICLE|BR)$/.test(g) ? `\n${t}\n` : t;
  };
  return go(d.body).replace(/\n{3,}/g, '\n\n').trim();
}
export const plain = (s: string) => s.replace(/\*\*|__|`|^\s*#+\s*|^\s*[-*•]\s+|^\s*\|?[ :|-]*-{3}[ :|-]*$/gm, '').replace(/\[(\d+(?:,\s*)?)+\]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[ \t]+/g, ' ').trim();
export type Piece = { s: string; id?: string };
// 글을 앱 이름과 나머지로 나눈다. 글이 길면 앱 이름이 나온 문장만 남긴다
export function pieces(text: string, marks: Mark[], max = 190): Piece[][] {
  const at = marks.flatMap(m => m.at.map(([a, b]) => ({ a, b, id: m.id }))).sort((x, y) => x.a - y.a || y.b - x.b).filter((m, i, L) => !L.slice(0, i).some(o => o.b > m.a)), out: Piece[][] = []; let from = 0, used = 0;
  for (const m of [...text.matchAll(/[.!?](?:\n+|(?=\s|$))|\n+|$/g)]) {
    const to = m.index + m[0].length, own = at.filter(x => x.a >= from && x.b <= to); if (text.slice(from, to).trim() && (text.length <= max || (own.length && used < max))) { let p = from; const L: Piece[] = []; for (const x of own) { if (x.a > p) L.push({ s: text.slice(p, x.a) }); L.push({ s: text.slice(x.a, x.b), id: x.id }); p = x.b; } L.push({ s: text.slice(p, to) }); out.push(L.filter(x => x.s)); used += to - from; } from = to;
  }
  return out;
}
// 직접 쓴 예시. 실제 AI 답을 옮긴 것이 아니다
export const SAMPLE = '오디오북 앱은 이렇게 골라 보세요.\n- 밀리의 서재: 전자책도 함께 볼 때\n- 윌라: 성우 목소리로 들을 때\n- 오디오클립: 무료로 들을 때\n- 오디언도서관: 도서관 회원일 때\n\n읽고 싶은 글은 포켓에 모아 두면 편해요.';
