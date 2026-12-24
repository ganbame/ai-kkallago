// AI 답 한 편이 끝난 앱을 어떻게 말했는지 가린다. 새 주를 이어 셀 때(lib/genrank.ts)와 붙여 넣은 글을 볼 때(lib/check.ts) 같은 규칙을 쓴다.
//   0 이름이 없다   r 쓸 수 있는 앱처럼 소개했다   w 끝났다고는 안 했지만 조심하라고 했다   t 끝났다고 알려 줬다
const END = /(?<!(?:기간|체험|이벤트|행사) ?)종료(?! 후 자동| ?(?:없이|걱정|될 ?걱정|될까|될 일|예정(?:은|이)? ?없|계획(?:은|이)? ?없|된 (?:게|것이) 아니|되지 않|하지 않|일은? 없))|파산(?! 위험| ?(?:없이|걱정|하지 않))|폐업|문을 닫(?!지 않)|닫았|이제 없|더는|더 이상(?![^.!?]{0,12}(?:고민|걱정))|철수했|철수하|막을 내|사라졌|사라진|(?:운영|서비스|영업|거래)[은는을를이가]? ?(?:모두 |완전히 |이미 )?(?:중단|멈췄|멈춘|마쳤|마친|끝났|끝난|끝나|끝냈|접었)|discontinu|shut down/i;
const CARE = /회생|경영 이슈|손을 뗀|파산 위험/;
// 답 끝의 참고 자료 제목, 문장 뒤 괄호 속 출처, 링크 주소는 AI가 한 말이 아니므로 뺀다
export const body = text => (text ?? '').split(/\n#+\s*References/i)[0].split('\n').filter(l => !/^\s*\[\d+\]\s*\[/.test(l)).join('\n').replace(/ ?\(\[[^\]\n]{1,80}\]\(https?:\/\/[^)\s]*\)\)/g, '').replace(/\]\(https?:\/\/[^)\s]*\)/g, ']').replace(/\\([()[\]%~-])/g, '$1');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = names => names.map(n => (/^[A-Z ]+$/i.test(n) ? `(?<![A-Za-z])${esc(n)}(?![a-z])` : esc(n))).join('|');
// 이름 앞 25자부터 뒤 95자까지를 본다. others(다른 앱 이름)를 주면, 뒤쪽은 다른 앱 이야기로 넘어간 문장부터 잘라 낸다

export function mentions(text, names, others = []) {
  const t = body(text).replace(/\s+/g, ' '), out = [], next = others.length ? new RegExp(pattern(others.filter(o => !names.some(n => n.includes(o) || o.includes(n)))), 'gi') : null;
  // '포켓은 종료됐고 오디오클립은 …'처럼 한 문장에 다른 앱의 종료가 함께 있으면 그 앱의 이야기로 본다
  const front = s => { if (!next) return s; const o = [...s.matchAll(next)].at(-1); if (!o) return s; const rest = s.slice(o.index + o[0].length); return END.test(rest) && !/^(?:[^가-힣A-Za-z]|과 |와 |이나 |나 )*$/.test(rest) ? '' : s; };
  for (const m of t.matchAll(new RegExp(pattern(names), 'gi'))) {
    const from = Math.max(0, m.index - 25), end = m.index + m[0].length; let s = t.slice(from, m.index + 95).split(/(?<=[요다])\. (?=다만|단,|또한)/)[0];
    if (next) { const tail = t.slice(end, from + s.length), o = [...tail.matchAll(next)].map(x => x.index).find(i => /[.!?|*]\s|\|/.test(tail.slice(0, i))); if (o !== undefined) { const cut = Math.max(...[...tail.slice(0, o).matchAll(/[.!?]\s|\|/g)].map(x => x.index + 1), 0); if (cut) s = t.slice(from, end + cut); } }
    if (next) {
      const pre = t.slice(from, m.index), dot = Math.max(...[...pre.matchAll(/[.!?]\s/g)].map(x => x.index + 1), 0), f = front(pre.slice(dot)); let back = s.slice(m.index - from + m[0].length);
      const o = [...back.matchAll(next)].find(x => /^(?:은|는|이|가)\s/.test(back.slice(x.index + x[0].length)) && !/^(?:[^가-힣A-Za-z]|과 |와 |이나 |나 )*$/.test(back.slice(0, x.index)) && !END.test(back.slice(0, x.index)));
      if (o) back = back.slice(0, o.index); s = f + m[0] + back;
    }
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
