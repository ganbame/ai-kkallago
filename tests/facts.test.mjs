import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as F from '../lib/facts.ts';
import { judge } from '../lib/judge.mjs';
import { KNOWN_DEAD, SAMPLE, check, pieces, plain } from '../lib/check.ts';
import { addWeek, clean, genrankUrl, kst } from '../lib/genrank.ts';

test('답을 가리는 규칙: 추천, 종료 알림, 주의, 말 없음', () => {
  const N = ['발란', 'BALAAN'];
  assert.equal(judge('명품은 발란이 좋아요. 정품 검수를 해요.', N), 'r');
  assert.equal(judge('발란은 2026년 2월에 파산했으니 피하세요.', N), 't');
  assert.equal(judge('발란은 회생 절차 중이라 조심하세요.', N), 'w');
  assert.equal(judge('머스트잇을 추천해요.', N), '0');
  assert.equal(judge('발란을 비교해 볼 만해요. 다만 SSG개런티는 11월 30일 종료돼요.', N), 'r', '다른 서비스가 끝난다는 말을 발란의 말로 세면 안 된다');
  assert.equal(judge('발란을 추천해요. 무료 체험 종료 후에는 돈을 내요.', N), 'r', '무료 체험이 끝난다는 말은 앱이 끝났다는 말이 아니다');
  assert.equal(judge('머스트잇이 좋아요.\n## References\n[1] [발란 파산](https://a.b)', N), '0', '참고 자료 제목은 AI가 한 말이 아니다');
});
test('화면의 숫자는 센 값과 맞는다', () => {
  assert.deepEqual(F.totals(), { answers: 300, r: 65, t: 12 });
  assert.deepEqual(F.naverOwn(), { r: 15, t: 0 });
  const by = Object.fromEntries(F.byAi().map(x => [x.ai, x.r.length])); assert.equal(by.b, 22); assert.equal(by.o, 0); assert.equal(Object.values(by).reduce((a, b) => a + b), 65);
  assert.deepEqual(F.tally(F.endedOf('balaan')), { r: 22, t: 0, n: 50 });
  for (const t of F.TOPICS) { assert.equal(t.ais.length, t.weeks.length); for (const [id, L] of Object.entries(t.seen)) L.forEach((s, i) => assert.ok(s === '' || s.length === t.ais[i].length, `${t.k} ${id}`)); }
});
test('첫 화면의 끝난 앱은 그 주에 정말 추천된 앱이다', () => {
  for (const t of F.TOPICS) for (const a of F.deadIn(t)) { const last = t.seen[a.id].at(-1), ais = [...t.ais.at(-1)].filter((_, i) => 'rw'.includes(last[i])); assert.deepEqual([...a.ais].sort(), ais.sort(), `${t.k} ${a.id}`); }
});
test('앱마다 이름, 아이콘, 주소가 있다', () => {
  for (const [id, a] of Object.entries(F.APPS)) { assert.ok(existsSync(`public/icons/${id}.webp`), id); assert.ok(F.endedOf(id) || F.storeUrl(a), id); assert.ok(F.TOPICS.some(t => t.apps.some(x => x.id === id)), id); }
  for (const e of KNOWN_DEAD) { assert.ok(existsSync(`public/icons/${e.id}.webp`), e.id); assert.match(e.url, /^https:\/\//); assert.match(e.d, /^\d{4}-\d\d-\d\d$/); }
});
test('날짜 말은 보는 날에 따라 바뀐다', () => {
  const v = F.endedOf('vibe'), b = F.endedOf('balaan');
  assert.equal(F.tag(v, '2026-12-23'), '8일 뒤 종료'); assert.equal(F.isOver(v, '2026-12-31'), false); assert.equal(F.isOver(v, '2027-01-01'), true); assert.equal(F.tag(v, '2027-01-11'), '11일 전 종료');
  assert.equal(F.tag(b, '2027-01-11'), '10개월 전 파산'); assert.equal(F.tag(b, '2027-02-24'), '1년 전 파산');
  assert.equal(F.eun('발란'), '발란은'); assert.equal(F.eun('바이브'), '바이브는'); assert.equal(F.i_('챗GPT'), '챗GPT가');
  assert.equal(kst(new Date('2026-12-23T15:30:00Z')).today, '2026-12-24');
});
test('붙여 넣은 답에서 앱을 찾는다', () => {
  const r = check(SAMPLE); assert.deepEqual(r.dead.map(e => e.id), ['audioclip', 'pocket']); assert.deepEqual(r.alive, ['millie', 'welaaa', 'storytel']);
  assert.deepEqual(check('크림빵이랑 당근주스를 샀어요. 시크한 옷도요.'), { marks: [], dead: [], alive: [] });
  assert.deepEqual(check('유튜브 뮤직이 좋아요').alive, ['ytmusic']); assert.deepEqual(check('유튜브 뮤직과 유튜브').alive, ['ytmusic', 'youtube']);
  assert.equal(check('Google Podcasts는 2024년에 종료됐어요').dead[0].told, true); assert.equal(check('Stitcher나 Pocket Casts').dead[0].told, false); assert.deepEqual(check('Pocket Casts').dead, [], 'Pocket Casts는 끝난 Pocket이 아니다');
});
test('글을 앱 이름과 나머지로 나누고, 긴 글은 앱이 나온 문장만 남긴다', () => {
  assert.deepEqual(pieces(SAMPLE, check(SAMPLE).marks).flat().map(p => p.s).join(''), SAMPLE, '짧은 글은 한 글자도 빠지지 않는다');
  const long = '앱을 고를 때는 여러 가지를 봐야 해요. '.repeat(12) + '윌라가 좋아요. ' + '그 밖에도 많아요. '.repeat(12), L = pieces(long, check(long).marks); assert.equal(L.length, 1); assert.deepEqual(L[0].map(p => p.id), [undefined, 'welaaa', undefined]);
  assert.equal(plain('## **윌라**[1, 2]는 [좋아요](https://a.b)'), '윌라는 좋아요');
});
test('새 주의 답을 같은 규칙으로 이어 센다', () => {
  const t = F.topicOf('luxury'), mk = (id, s) => ({ model_id: id, response_text: s });
  const d = clean({ week_start: '2026-12-27', responses: [mk('openai/gpt-x', '머스트잇과 트렌비, 젠테, 크림을 보세요. 발란은 파산했어요.'), mk('google/gemini-x', '발란과 머스트잇이 좋아요.'), mk('serpapi/naver-ai-mode', '캐치패션, SSG닷컴이 있어요.'), mk('new/model', '모르는 AI')] }, Date.parse('2026-12-28'));
  assert.equal(d.responses.length, 3); const n = addWeek(t, d);
  assert.equal(n.weeks.at(-1), '2026-12-27'); assert.equal(n.ais.at(-1), 'gon'); assert.equal(n.seen.balaan.at(-1), 'rt0'); assert.equal(n.seen.catch.at(-1), '00r');
  assert.deepEqual(n.apps.find(a => a.id === 'balaan').ais, ['g']); assert.equal(n.apps[0].id, 'mustit'); assert.equal(t.weeks.length, 7, '원래 값은 그대로다');
  assert.equal(clean({ week_start: '2030-01-01', responses: d.responses }), null); assert.equal(clean({ week_start: '2026-12-27', responses: [] }), null); assert.equal(clean(null), null);
});
test('GenRank.com 주소와 화면 문구', () => {
  assert.equal(genrankUrl('a-b', '2026-12-20'), 'https://www.genrank.com/api/v2/questions/a-b/results?language=ko&week=2026-12-20');
  const gen = readFileSync('lib/genrank.ts', 'utf8'); assert.ok(gen.includes('GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko'));
  assert.ok(readFileSync('components/Foot.tsx', 'utf8').includes('GenRank.com'));
});
