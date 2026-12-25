import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDED, TOPICS, cells, tally } from '../lib/facts.ts';
import * as G from '../lib/guess.ts';

const T = TOPICS.find(t => t.k === 'luxury'), week = (w, ais, s) => ({ ...T, weeks: [...T.weeks, w], ais: [...T.ais, ais], seen: { ...T.seen, balaan: [...T.seen.balaan, s] } });
test('맞히기: 주마다 앱이 돌아가고, 모든 앱에 이번 주 잰 값이 있다', () => {
  assert.deepEqual(['2026-12-27', '2027-01-03', '2027-01-10', '2027-01-17', '2026-12-20'].map(w => G.roundOf(w).id), ['balaan', 'audioclip', 'googlepod', 'balaan', 'googlepod']);
  for (const { id, k } of G.ROUND) { const t = TOPICS.find(t => t.k === k), e = ENDED.find(e => e.id === id); assert.ok(e.in.includes(k)); assert.equal(Object.keys(G.marksIn(t, id, t.weeks.at(-1))).length, t.ais.at(-1).length); }
});
test('맞히기: 단서로 주는 횟수를 모두 더하면 사이트의 다른 숫자와 같다', () => {
  const e = ENDED.find(e => e.id === 'balaan'), L = [...'cgovnbmp'].map(ai => G.past(T, 'balaan', ai, '2027-01-01'));
  assert.equal(L.reduce((n, x) => n + x.r, 0), tally(e).r); assert.equal(L.reduce((n, x) => n + x.n, 0), cells(e).length);
  assert.deepEqual(G.past(T, 'balaan', 'g', '2026-12-20'), { n: 6, r: 4 }); // 채점할 주는 단서에 넣지 않는다
});
test('맞히기: 끝났다고 알린 답은 추천이 아니고, 그 주에 재지 않은 AI는 세지 않는다', () => {
  const t = week('2026-12-27', 'cgo', '0rt'), g = G.grade('cgovnb', 'gn', t, 'balaan', '2026-12-27');
  assert.deepEqual([g.hit, g.all], [3, 3]); assert.deepEqual(g.rows.map(r => r.ok), [true, true, true, null, null, null]);
  assert.deepEqual(G.grade('cgo', 'co', t, 'balaan', '2026-12-27').hit, 0);
});
test('맞히기: 고른 뒤 처음 나온 주로 채점하고, 새 주가 없으면 기다린다', () => {
  const s = { base: '2026-12-20', id: 'balaan', ais: 'cgo', picks: 'g' }, a = week('2026-12-27', 'cgo', '0r0'); assert.equal(G.resultWeek(s, T), undefined); assert.equal(G.resultWeek(s, a), '2026-12-27');
  assert.equal(G.resultWeek(s, { ...a, weeks: [...a.weeks, '2027-01-03'] }), '2026-12-27');
});
test('맞히기: 저장한 값이 망가져 있어도 처음 상태로 연다', () => {
  for (const s of [null, '', 'x', 'null', '[]', '{"now":{"base":"x","id":"balaan","ais":"c","picks":""}}', '{"now":{"base":"2026-12-20","id":"none","ais":"c","picks":""}}', '{"now":{"base":"2026-12-20","id":"balaan","ais":"zz","picks":""}}']) { const r = G.read(s); assert.equal(r.now, undefined, s); assert.deepEqual([r.hit, r.all], [0, 0]); }
  assert.equal(G.read('{"now":{"base":"2026-12-20","id":"balaan","ais":"cgo","picks":"g"},"hit":9,"all":6}').hit, 6);
});
test('맞히기: 캘린더에는 있을 수 있는 주만 넣는다', () => {
  assert.ok(G.remindable('2026-12-27')); for (const w of ['2026-12-20', '2026-12-28', '2040-01-01', 'x', '2026-13-99']) assert.ok(!G.remindable(w), w);
  const c = G.reminder('2026-12-27', 'https://x.test/#guess'); assert.match(c, /DTSTART;VALUE=DATE:20261229/); assert.match(c, /TRIGGER;RELATED=START:PT9H/); assert.match(c, /발란/);
});
test('맞히기: 캘린더 주소에 담은 것을 되살리고, 이상한 값은 버린다', () => {
  const s = { base: '2026-12-20', id: 'balaan', ais: 'cgovnb', picks: 'gn' }, u = G.unpack(G.pack(s)); assert.deepEqual({ ...u, seen: undefined }, { ...s, seen: undefined }); assert.equal(G.unpack(G.pack({ ...s, picks: '' })).picks, '');
  for (const v of [undefined, null, '', 'a.b', '2026-12-20.balaan.cgo.g\r\nX', '2026-12-20.<b>.cgo.g']) assert.equal(G.unpack(v), undefined);
});
