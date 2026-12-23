// 내가 쓰는 앱. 이 브라우저에만 저장하고, 다시 올 때마다 끝난 앱 목록과 맞춰 본다
//   id는 셋 중 하나다: 쓸 수 있는 앱('melon'), 끝난 앱('pocket'), 목록에 없는 앱('x:노션')
import { KNOWN_DEAD, check, type Dead } from './check.ts';
import { APPS, icon, isOver, type AppId } from './facts.ts';

export const MY = '#c3d653'; // 다른 주제와 겹치지 않는 종이 색
export type Mine = { ids: string[]; seen: string[] }; // seen: 지난번에 왔을 때 이미 끝나 있던 앱
const KEY = 'kkallago.my', NONE: Mine = { ids: [], seen: [] };
const clean = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length < 42))].slice(0, 60) : []);
export function load(): Mine { try { const d = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return { ids: [...new Set(clean(d.ids).map(again))], seen: clean(d.seen) }; } catch { return NONE; } }
export function save(m: Mine) { try { if (m.ids.length) localStorage.setItem(KEY, JSON.stringify(m)); else localStorage.removeItem(KEY); return true; } catch { return false; } } // 비공개 창처럼 저장이 막힌 곳에서는 이번에만 쓴다
// 이름만 적어 둔 앱이 그사이 목록에 올랐으면 그 앱으로 바꾼다
const again = (id: string) => (id.startsWith('x:') ? idOf(id.slice(2)) : id);
export function idOf(name: string) { const s = name.trim().replace(/\s+/g, ' ').slice(0, 24), f = check(s); return f.marks.length === 1 ? f.marks[0].id : `x:${s}`; }
export type MyApp = { id: string; n: string; img: string; href: string; dead?: Dead };
export function appOf(id: string): MyApp | null {
  const dead = KNOWN_DEAD.find(e => e.id === id);
  if (dead) return { id, n: dead.n, img: icon(id), href: id in APPS ? `/app/${id}` : dead.url, dead };
  if (id in APPS) return { id, n: APPS[id as AppId].n, img: icon(id), href: `/app/${id}` };
  const n = id.slice(2); return id.startsWith('x:') && n ? { id, n, img: tile(n), href: `https://play.google.com/store/search?c=apps&hl=ko&gl=KR&q=${encodeURIComponent(n)}` } : null;
}
export const overNow = (ids: string[], today: string) => ids.filter(id => { const e = KNOWN_DEAD.find(e => e.id === id); return e && isOver(e, today); });
// 아이콘이 없는 앱은 이름을 적은 네모로 그린다
function tile(n: string) {
  const s = n.replace(/[&<>"]/g, ''), L = s.length > 4 ? (s.includes(' ') && s.indexOf(' ') < 7 ? [s.slice(0, s.indexOf(' ')), s.slice(s.indexOf(' ') + 1)] : [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))]).map(x => x.slice(0, 7)) : [s], w = Math.max(...L.map(x => [...x].reduce((a, c) => a + (/[가-힣]/.test(c) ? 0.95 : 0.62), 0))), z = Math.min(34, 76 / w);
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><g font-family="system-ui,sans-serif" font-weight="700" font-size="${z.toFixed(1)}" text-anchor="middle" fill="#000">${L.map((x, i) => `<text x="50" y="${(50 + z * 0.35 + (i - (L.length - 1) / 2) * z * 1.12).toFixed(1)}">${x}</text>`).join('')}</g></svg>`)}`;
}
// 끝나는 날을 캘린더에 넣는 파일. 사흘 전에 알린다
export function calendar(e: Dead) {
  const d = e.d.replaceAll('-', ''), next = new Date(Date.parse(e.d) + 864e5).toISOString().slice(0, 10).replaceAll('-', '');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kkallago//KO', 'BEGIN:VEVENT', `UID:${e.id}-${d}@kkallago`, `DTSTAMP:${d}T000000Z`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${e.n} 끝나는 날`, `DESCRIPTION:필요한 자료를 미리 옮겨 두세요. ${e.url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e.n} 사흘 뒤에 끝나요`, 'TRIGGER:-P3D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'))}`;
}
// 고르기 화면에 먼저 보여 줄, 많이 쓰는 앱. 끝난 앱도 표시 없이 섞는다
export const FIRST = 'youtube netflix karrot melon coupangplay ytmusic spotify tving bunjang millie genie wavve disney joongna vibe kream watcha naverplus ssg audioclip flo applemusic welaaa lotteon navertv yes24 soldout podbbang serieson skype mustit kakaotv trenbe pocket balaan'.split(' ');
export const REST = [...Object.keys(APPS), ...KNOWN_DEAD.map(e => e.id)].filter((id, i, L) => L.indexOf(id) === i && !FIRST.includes(id));
