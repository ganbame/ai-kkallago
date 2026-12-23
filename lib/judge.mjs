// AI 답 한 편이 끝난 앱을 어떻게 말했는지 가린다. 주간 갱신(scripts/refresh.mjs)과 사이트(lib/genrank.ts)가 같은 규칙을 쓴다.
//   0 이름이 없다   r 쓸 수 있는 앱처럼 소개했다   w 끝났다고는 안 했지만 조심하라고 했다   t 끝났다고 알려 줬다
const END = /(?<!(?:기간|체험|이벤트|행사) ?)종료(?! 후 자동)|파산(?! 위험)|폐업|문을 닫|닫았|이제 없|더는|더 이상|discontinu|shut down/i;
const CARE = /회생|경영 이슈|손을 뗀|파산 위험/;
// 답 끝의 참고 자료 제목, 문장 뒤 괄호 속 출처, 링크 주소는 AI가 한 말이 아니므로 뺀다
export const body = text => (text ?? '').split(/\n#+\s*References/i)[0].split('\n').filter(l => !/^\s*\[\d+\]\s*\[/.test(l)).join('\n').replace(/ ?\(\[[^\]\n]{1,80}\]\(https?:\/\/[^)\s]*\)\)/g, '').replace(/\]\(https?:\/\/[^)\s]*\)/g, ']').replace(/\\([()[\]%~-])/g, '$1');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = names => names.map(n => (/^[A-Z ]+$/i.test(n) ? `(?<![A-Za-z])${esc(n)}(?![a-z])` : esc(n))).join('|');
// 이름 앞 25자부터 뒤 95자까지를 본다. others(다른 앱 이름)를 주면, 뒤쪽은 다른 앱 이야기로 넘어간 문장부터 잘라 낸다

export function mentions(text, names, others = []) {
  const t = body(text).replace(/\s+/g, ' '), out = [], next = others.length ? new RegExp(pattern(others.filter(o => !names.some(n => n.includes(o) || o.includes(n)))), 'gi') : null;
  for (const m of t.matchAll(new RegExp(pattern(names), 'gi'))) {
    const from = Math.max(0, m.index - 25), end = m.index + m[0].length; let s = t.slice(from, m.index + 95).split(/(?<=[요다])\. (?=다만|단,|또한)/)[0];
    if (next) { const tail = t.slice(end, from + s.length), o = [...tail.matchAll(next)].map(x => x.index).find(i => /[.!?|*]\s|\|/.test(tail.slice(0, i))); if (o !== undefined) { const cut = Math.max(...[...tail.slice(0, o).matchAll(/[.!?]\s|\|/g)].map(x => x.index + 1), 0); if (cut) s = t.slice(from, end + cut); } }
    out.push(s);
  }
  return out;
}

export function judge(text, names, others = []) {
  const L = mentions(text, names, others);
  if (!L.length) return '0';
  if (L.some(s => END.test(s))) return 't';
  return L.some(s => CARE.test(s)) ? 'w' : 'r';
}
// GenRank.com의 모델 이름을 한 글자로 줄인 것. 화면 이름은 lib/facts.ts의 AIS
export const AI_OF = { anthropic: 'c', google: 'g', openai: 'o', 'serpapi/google-ai-overview': 'v', 'serpapi/naver-ai-mode': 'n', 'serpapi/naver-ai-overview': 'b', 'serpapi/google-ai-mode': 'm', 'serpapi/bing-copilot': 'p' };
export const aiOf = id => AI_OF[id] ?? AI_OF[id.split('/')[0]];
