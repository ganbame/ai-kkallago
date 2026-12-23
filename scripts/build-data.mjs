// 받아 둔 AI 답(저장소에 올리지 않는 .cache/raw.json)에서 화면에 쓰는 값만 뽑아 data/answers.json을 만든다. 답 원문은 남기지 않는다.
//   node scripts/build-data.mjs [원문 파일]
import { readFileSync, writeFileSync } from 'node:fs';
import { aiOf, judge } from '../lib/judge.mjs';
const read = p => JSON.parse(readFileSync(p, 'utf8'));
const raw = read(process.argv[2] ?? '.cache/raw.json'), topics = read('data/topics.json'), ended = read('data/ended.json');
const apps = read('data/apps.json'), namesOf = id => [apps[id].n, ...apps[id].as], others = id => Object.keys(apps).filter(x => x !== id).flatMap(namesOf);
const bySlug = Object.fromEntries(Object.values(raw).map(v => [v.slug, v.weeks]));
const weeks = Object.keys(bySlug[topics[0].slug]).sort();
const out = { weeks, topics: {} };
for (const t of topics) {
  const W = bySlug[t.slug], ais = weeks.map(w => W[w].responses.map(r => aiOf(r.model_id)).join(''));
  const seen = {};
  for (const e of ended.filter(e => e.in.includes(t.k))) seen[e.id] = weeks.map((w, i) => e.from && w < e.from ? '' : W[w].responses.map(r => judge(r.response_text, namesOf(e.id), others(e.id))).join(''));
  out.topics[t.k] = { ais, seen };
}
writeFileSync('data/answers.json', JSON.stringify(out, null, 1) + '\n');
// 인용한 문장이 정말 그 주 그 AI의 답에 있는지 대조한다
let bad = 0;
for (const e of ended) for (const [k, q] of Object.entries(e.quote ?? {})) {
  const r = bySlug[topics.find(t => t.k === k).slug][q.week].responses[out.topics[k].ais[weeks.indexOf(q.week)].indexOf(q.ai)];
  const flat = s => s.replace(/[^\p{L}\p{N}]/gu, ''); if (!flat(r.response_text).includes(flat(q.text))) { bad++; console.log('원문에 없는 인용:', e.id, k); }
}
console.log(`측정한 주 ${weeks.length}개, 질문 ${topics.length}개, 답 ${Object.values(out.topics).reduce((n, t) => n + t.ais.join('').length, 0)}편. 틀린 인용 ${bad}개`);
if (bad) process.exit(1);
