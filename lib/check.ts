// 붙여 넣은 AI 답에서 아는 앱 이름을 찾는다. 글은 브라우저 밖으로 나가지 않는다
import apps from '../data/app-names.json' with { type: 'json' };
import more from '../data/more-ended.json' with { type: 'json' };
import { APPS, ENDED, type AppId } from './facts.ts';
import { judge } from './judge.mjs';
import { key, names, okay } from './names.ts';

export type Dead = { id: string; n: string; d: string; month?: boolean; kind: string; by: string; url: string; as: string[]; store?: 'gone' | 'still'; ask?: string; m?: string[]; to?: string; after?: string; how?: string }; // to: 회사가 옮겨 가라고 안내한 앱, m: 이름이 흔한 말이라 이 표기만 찾는다
export const KNOWN_DEAD: Dead[] = [...ENDED.map(e => ({ ...e, as: APPS[e.id].as })), ...(more as Dead[])];
export type Mark = { id: string; at: readonly (readonly [number, number])[] };
export type Found = { dead: (Dead & { told: boolean })[]; alive: AppId[]; marks: Mark[]; rest: string[] }; // rest: 앱 이름 같지만 목록에 없는 말
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 한글 이름 뒤에는 조사나 앱·뮤직 같은 말만 올 수 있다. '크림빵'의 크림이나 '당근주스'의 당근은 앱이 아니다
const TAIL = '(?=$|[^가-힣A-Za-z0-9]|앱|은|는|이|가|을|를|과|와|도|의|에|로|으로|랑|이랑|만|부터|까지|처럼|보다|이나|나|라|이라|입|예요|이에요|요(?![가-힣])|닷컴)';
const made = new Map<string, RegExp>(); // 같은 이름 묶음의 정규식은 한 번만 만든다
export const find = (text: string, names: string[]) => {
  const id = names.join('|'), re = made.get(id) ?? new RegExp([...names].sort((a, b) => b.length - a.length).map(n => (/^[\x20-\x7e]+$/.test(n) ? `(?<![A-Za-z])${esc(n)}(?![A-Za-z])` : `(?<![가-힣A-Za-z])${esc(n)}${TAIL}`)).join('|'), /[가-힣]/.test(names.join('')) ? 'gi' : 'g'); made.set(id, re);
  return [...text.matchAll(re)].map(m => [m.index, m.index + m[0].length] as const);
};
// 이름이 흔한 낱말인 앱은 앞뒤에 이런 말이 붙으면 다른 것이다: 포켓 와이파이, 바이브 코딩, 크림 파스타, 당근 케이크
const NOT: Record<string, [before: RegExp | null, after: RegExp | null]> = {
  pocket: [/(?:오즈모|osmo|dji|핫|스냅|스마트) ?$/i, /^(?: ?(?:와이파이|캐스트|북|몬|용|형|사이즈|머니|카메라|가이드|스타일러스|프린터|티슈|거울|선풍기|안에|속에)|에 (?:넣|쏙|들어)| (?:Casts?|Wi-?Fi|Option|FM|Guide|Book)\b)/i],
  vibe: [/(?:힙한|좋은|특유의|감성|공간|카페|전시장|여름|도시|편안한|자유로운) ?$/, /^(?: ?(?:코딩|코더|체크)|[가를] (?:있는|넘치|느껴|느끼))/],
  kream: [/(?:수분|핸드|재생|아이|영양|보습|휘핑|데이|나이트|사워|쉐이빙|바디|커스터드) ?$/, /^ ?(?:파스타|색|소스|치즈|빵|스프|수프|타입|제형|케이크|브륄레|커피|라떼|리조또|을 (?:바르|발라)|이 (?:느끼|부드))/],
  karrot: [null, /^ ?(?:케이크|주스|라페|채|볶음|수프|스틱|김밥|과 채찍|[을은] (?:썰|볶|갈|넣|얇|깨끗|씻|채))/],
  nest: [null, /^ ?(?:허브|미니|오디오|캠|도어벨|온도|와이파이|Hub|Mini|Audio|Cam|Wifi|Doorbell)/i],
  melon: [null, /^ ?(?:빵|소다|맛|빙수|주스|우유|껍질)/],
  wavve: [null, /^ ?(?:펌|머리|파마)/],
};
const real = (id: string, text: string, at: (readonly [number, number])[]) => { const n = NOT[id]; if (!n) return at; const L = at.filter(([a, b]) => !(n[0]?.test(text.slice(Math.max(0, a - 8), a)) || n[1]?.test(text.slice(b, b + 12)))); return L.length < at.length && !/앱|어플|플랫폼|거래/.test(text) ? [] : L; }; // 요리 이야기라면 그 글의 '크림'은 모두 앱이 아니다
const deadNames = (e: Dead) => e.m ?? [e.n, ...e.as];
const EVERY = [...KNOWN_DEAD.flatMap(deadNames), ...Object.values(APPS).flatMap(a => [a.n, a.full, a.now, ...a.as])].filter(x => x !== undefined), isKnown = (s: string) => find(s, EVERY).length > 0;
// 이름만 아는 앱. 쓸 수 있는지는 확인하지 않았으므로 '아직 확인하지 않은 이름'으로 보여 준다. 흔한 낱말과 같은 이름(maybe)은 앱 이야기일 때만 찾는다
const heard = apps.names.map(x => { const L = x.split('|').map(s => s.replace('?', '')); return { n: L[0], sure: x.split('|').filter(s => !s.startsWith('?') && !x.startsWith('?')).concat(x.startsWith('?') ? L.slice(1).filter(s => /[A-Za-z]{4}/.test(s)) : []), maybe: x.split('|').flatMap((s, i) => (s.startsWith('?') || (i === 0 && x.startsWith('?')) ? [s.replace('?', '')] : [])) }; });
const heardIn = (text: string, had: Mark[]) => {
  const sure = heard.map(h => ({ n: h.n, at: h.sure.length ? find(text, h.sure) : [], h })), clue = sure.filter(x => x.at.length).length + had.length, appy = /앱|어플/.test(text);
  return sure.flatMap(x => { const at = [...x.at, ...(x.h.maybe.length ? find(text, x.h.maybe).filter(([a, b]) => { const pre = text.slice(Math.max(0, a - 3), a); if (/['‘“"]$/.test(pre)) return true; if (!(clue > 1 || appy) || (text.slice(a, b) === '줌' && /(?:려|여|어|아|워|해|게|와|춰) $/.test(pre))) return false; const lo = a - text.slice(0, a).split(/[.!?\n]/).at(-1)!.length, hi = b + text.slice(b).split(/[.!?\n]/)[0].length, s = text.slice(lo, hi); return /앱|어플/.test(s) || /^\s*(?:\d+[.)]|\d\uFE0F?\u20E3|[-*•#①-⑳]|\p{Extended_Pictographic}|\uFE0F)*\s*$/u.test(text.slice(text.lastIndexOf('\n', a) + 1, a)) || [...had, ...sure.filter(o => o !== x)].some(o => o.at.some(([c, d]) => c >= lo && d <= hi)) || /[,/·] ?$|(?:와|과|나|및) $/.test(text.slice(Math.max(0, a - 3), a)) || /^ ?[,/·]/.test(text.slice(b)); }) : [])].sort((p, q) => p[0] - q[0]); return at.length ? [{ n: x.n, at }] : []; });
};
// text는 화면에 펼칠 글, rich는 제목과 굵은 글씨 표시가 남아 있는 원래 글
export function check(text: string, rich = text): Found {
  const hits: Mark[] = [];
  const money = /가계부|YNAB|Credit Karma|예산/.test(text) && !/Mint Mobile|민트 ?모바일/i.test(text); // 'Mint'는 흔한 말이라 가계부 이야기일 때만 찾는다
  for (const e of KNOWN_DEAD) { const at = real(e.id, text, find(text, e.id === 'mint' && money ? [...deadNames(e), 'Mint', '민트'] : deadNames(e))); if (at.length) hits.push({ id: e.id, at }); }
  for (const id of Object.keys(APPS) as AppId[]) { if (hits.some(h => h.id === id) || ENDED.some(e => e.id === id)) continue; const a = APPS[id], at = real(id, text, find(text, [a.n, ...a.as])); if (at.length) hits.push({ id, at }); }
  // '유튜브 뮤직' 안의 '유튜브'처럼 더 긴 이름 속에만 있는 이름은 뺀다
  const kept = hits.filter(h => h.at.some(([a, b]) => !hits.some(o => o !== h && o.at.some(([c, d]) => c <= a && d >= b && d - c > b - a)))).sort((x, y) => x.at[0][0] - y.at[0][0]);
  const got = (n: string) => kept.some(h => h.at.some(([a, b]) => { const s = text.slice(a, b); return key(s) === key(n) || (s.includes('(') && key(s).includes(key(n))); }));
  // 더 긴 이름 속에 든 이름('네이버 지도' 속 '네이버')과 이미 찾은 앱은 뺀다
  const all = [...kept.map(h => ({ n: '', at: h.at })), ...heardIn(text, kept)], ear = all.filter(h => h.n && h.at.some(([a, b]) => !all.some(o => o !== h && o.at.some(([c, d]) => c <= a && d >= b && (d - c > b - a || !o.n))))), isHeard = (s: string) => ear.some(h => h.at.some(([a, b]) => key(text.slice(a, b)) === key(s)));
  // 문장 없이 이름만 적은 글('11번가, 티몬, 싸이월드')은 쉼표와 줄마다 이름 하나로 본다
  const bits = (/[\t|]/.test(text) ? '' : text.replace(/\([^)]*\)/g, '')).split(/[,/·\n]+/).map(x => x.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').trim()).filter(Boolean), bare = bits.length > 0 && bits.every(x => x.length <= (bits.length > 1 ? 16 : 23) && !/[.!?:]|(?:요|다|죠|까)$/.test(x));
  const other = (bare && !(bits.length === 1 && ear.length + kept.length) ? [...new Set(bits.length === 1 && /(?:때|는|은|로|면|엔) /.test(bits[0]) ? [bits[0].split(' ').at(-1)!].filter(okay) : bits)].filter(x => key(x).length > 1 && !isKnown(x) && !/(?:추천|순위|비교|종류)$/.test(x)) : names(rich, s => isKnown(s) || isHeard(s))).filter(n => !got(n) && !ear.some(h => h.at.some(([a, b]) => { const p = key(text.slice(a, b)), q = key(n); return p === q || p.includes(q) || (bare && q.includes(p)); }) || new RegExp(`${esc(n)} ?\\(`).test(text) && h.at.some(([a]) => text.slice(0, a).trimEnd().endsWith(`${n}(`) || text.slice(0, a).trimEnd().endsWith(`${n} (`))));
  const place = (n: string) => { const i = text.toLowerCase().indexOf(n.toLowerCase()); return i < 0 ? 1e9 : i; }, rest = [...ear.map(h => ({ n: text.slice(...h.at[0]), i: h.at[0][0] })), ...other.map(n => ({ n, i: place(n) }))].sort((a, b) => a.i - b.i).map(x => x.n).filter((n, i, L) => L.findIndex(m => key(m) === key(n)) === i);
  return { marks: kept, dead: kept.flatMap(h => { const e = KNOWN_DEAD.find(e => e.id === h.id); return e ? [{ ...e, told: judge(text, e.id === 'mint' && money ? [...deadNames(e), 'Mint', '민트'] : deadNames(e), EVERY) === 't' }] : []; }), alive: kept.flatMap(h => (h.id in APPS && !KNOWN_DEAD.some(e => e.id === h.id) ? [h.id as AppId] : [])), rest: rest.slice(0, 15) };
}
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
// 굵은 글씨나 목록 표시 같은 기호를 걷어 낸다
export const plain = (s: string) => s.replace(/\*\*|__|`|^\s*#+\s*|^\s*[-*•]\s+|^\s*\|?[ :|-]*-{3}[ :|-]*$/gm, '').replace(/\[(\d+(?:,\s*)?)+\]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[ \t]+/g, ' ').trim();
export type Piece = { s: string; id?: string };
// 글을 앱 이름과 나머지로 나눈다. 글이 길면 앱 이름이 나온 문장만 남긴다
export function pieces(text: string, marks: Mark[], max = 190): Piece[][] {
  const at = marks.flatMap(m => m.at.map(([a, b]) => ({ a, b, id: m.id }))).sort((x, y) => x.a - y.a || y.b - x.b).filter((m, i, L) => !L.slice(0, i).some(o => o.b > m.a)), out: Piece[][] = []; let from = 0, used = 0;
  for (const m of [...text.matchAll(/(?<!(?:^|\n)\s*\d{1,2})[.!?](?:\n+|(?=\s|$))|\n+|$/g)]) {
    const to = m.index + m[0].length, own = at.filter(x => x.a >= from && x.b <= to); if (text.slice(from, to).trim() && (text.length <= max || (own.length && used < max))) { let p = from; const L: Piece[] = []; for (const x of own) { if (x.a > p) L.push({ s: text.slice(p, x.a) }); L.push({ s: text.slice(x.a, x.b), id: x.id }); p = x.b; } L.push({ s: text.slice(p, to) }); out.push(L.filter(x => x.s)); used += to - from; } from = to;
  }
  return out;
}
// 직접 쓴 예시. 실제 AI 답을 옮긴 것이 아니다
export const SAMPLE = '오디오북 앱은 이렇게 골라 보세요.\n- 밀리의 서재: 전자책도 함께 볼 때\n- 윌라: 성우 목소리로 들을 때\n- 오디오클립: 무료로 들을 때\n- 오디언도서관: 도서관 회원일 때\n\n읽고 싶은 글은 포켓에 모아 두면 편해요.';
