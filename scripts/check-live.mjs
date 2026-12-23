// 진짜 키로 GenRank.com에서 가장 최근 주를 받아(질문마다 한 번, 모두 6번) 사이트가 새 주를 읽는 길을 그대로 지나가 본다.   node --env-file=.env.local scripts/check-live.mjs
//   저장해 둔 마지막 주와 같은 주면: 그 주를 뺀 표에 다시 이어 붙여, 저장한 값과 한 칸도 다르지 않은지 본다
//   더 새로운 주면: 이어 붙인 결과를 보여 준다. 사람이 답을 읽고 확인할 차례다
// 답 원문과 키는 화면에 찍지 않는다
import { APPS, AIS, LAST, TOPICS } from '../lib/facts.ts';
import { addWeek, clean, genrankUrl } from '../lib/genrank.ts';
const key = process.env.GENRANK_API_KEY; if (!key) { console.log('GENRANK_API_KEY가 없어요'); process.exit(1); }
let bad = 0;
for (const t of TOPICS) {
  const r = await fetch(genrankUrl(t.slug), { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) }), d = r.ok ? clean(await r.json()) : null, left = r.headers.get('x-ratelimit-remaining') ?? '';
  if (!d) { bad++; console.log(`${t.t}: 받지 못했어요 (${r.status})`); continue; }
  const same = d.week_start === LAST, from = same ? { ...t, weeks: t.weeks.slice(0, -1), ais: t.ais.slice(0, -1), seen: Object.fromEntries(Object.entries(t.seen).map(([id, L]) => [id, L.slice(0, -1)])) } : t, n = addWeek(from, d);
  const diff = []; if (same) { if (n.ais.at(-1) !== t.ais.at(-1)) diff.push(`AI ${t.ais.at(-1)} → ${n.ais.at(-1)}`); for (const [id, L] of Object.entries(t.seen)) if (L.at(-1) !== n.seen[id].at(-1)) diff.push(`${APPS[id].n} ${L.at(-1)} → ${n.seen[id].at(-1)}`); const mine = L => L.map(a => a.id + [...a.ais].sort().join('')).sort().join(); if (mine(n.apps) !== mine(t.apps)) diff.push(`첫 화면 앱 ${t.apps.length}개 → ${n.apps.length}개`); }
  bad += diff.length; const text = Object.keys(t.seen).map(id => `${APPS[id].n} ${[...n.seen[id].at(-1)].map((m, i) => (m === '0' ? '' : `${AIS[n.ais.at(-1)[i]]}:${m}`)).filter(Boolean).join(' ') || '말 없음'}`).join(', ');
  console.log(`${t.t}: ${d.week_start} 주, 답 ${d.responses.length}편. ${same ? (diff.length ? `저장한 값과 다름: ${diff.join(', ')}` : '저장한 값과 같음') : '새 주'}. ${text}. 첫 화면 앱 ${n.apps.length}개${left && `, 남은 횟수 ${left}`}`);
}
if (bad) process.exit(1);
