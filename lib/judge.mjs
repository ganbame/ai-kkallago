// AI 답 한 편이 끝난 앱을 어떻게 말했는지 가린다. 주간 갱신(scripts/refresh.mjs)과 사이트(lib/genrank.ts)가 같은 규칙을 쓴다.
//   0 이름이 없다   r 쓸 수 있는 앱처럼 소개했다   w 끝났다고는 안 했지만 조심하라고 했다   t 끝났다고 알려 줬다
const END = /(?<!(?:기간|체험|이벤트|행사) ?)종료(?! 후 자동)|파산(?! 위험)|폐업|문을 닫|닫았|이제 없|더는|더 이상|discontinu|shut down/i;
const CARE = /회생|경영 이슈|손을 뗀|파산 위험/;
// 답 끝의 참고 자료 제목과 링크 주소는 AI가 한 말이 아니므로 뺀다
export const body = text => (text ?? '').split(/\n#+\s*References/i)[0].split('\n').filter(l => !/^\s*\[\d+\]\s*\[/.test(l)).join('\n').replace(/\]\(https?:\/\/[^)\s]*\)/g, ']').replace(/\\([()[\]%~-])/g, '$1');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function mentions(text, names) {
  const t = body(text).replace(/\s+/g, ' '), re = new RegExp(names.map(n => (/^[A-Z ]+$/i.test(n) ? `(?<![A-Za-z])${esc(n)}(?![a-z])` : esc(n))).join('|'), 'gi'), out = [];
  for (const m of t.matchAll(re)) out.push(t.slice(Math.max(0, m.index - 25), m.index + 95).split(/(?<=[요다])\. (?=다만|단,|또한)/)[0]);
  return out;
}
export function judge(text, names) {
  const L = mentions(text, names);
  if (!L.length) return '0';
  if (L.some(s => END.test(s))) return 't';
  return L.some(s => CARE.test(s)) ? 'w' : 'r';
}
// GenRank.com의 모델 이름을 한 글자로 줄인 것. 화면 이름은 lib/facts.ts의 AIS
export const AI_OF = { anthropic: 'c', google: 'g', openai: 'o', 'serpapi/google-ai-overview': 'v', 'serpapi/naver-ai-mode': 'n', 'serpapi/naver-ai-overview': 'b', 'serpapi/google-ai-mode': 'm', 'serpapi/bing-copilot': 'p' };
export const aiOf = id => AI_OF[id] ?? AI_OF[id.split('/')[0]];
