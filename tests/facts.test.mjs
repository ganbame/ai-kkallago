import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as F from '../lib/facts.ts';
import { judge } from '../lib/judge.mjs';
import { KNOWN_DEAD, SAMPLE, check, pieces, plain } from '../lib/check.ts';
import { addWeek, before, clean, countSoon, genrankUrl, kst, sayOf } from '../lib/genrank.ts';
import * as M from '../lib/my.ts';

test('답을 가리는 규칙: 추천, 종료 알림, 주의, 말 없음', () => {
  const N = ['발란', 'BALAAN'];
  assert.equal(judge('명품은 발란이 좋아요. 정품 검수를 해요.', N), 'r');
  assert.equal(judge('발란은 2026년 2월에 파산했으니 피하세요.', N), 't');
  assert.equal(judge('발란은 회생 절차 중이라 조심하세요.', N), 'w');
  assert.equal(judge('머스트잇을 추천해요.', N), '0');
  assert.equal(judge('발란을 비교해 볼 만해요. 다만 SSG개런티는 11월 30일 종료돼요.', N), 'r', '다른 서비스가 끝난다는 말을 발란의 말로 세면 안 된다');
  assert.equal(judge('발란을 추천해요. 무료 체험 종료 후에는 돈을 내요.', N), 'r', '무료 체험이 끝난다는 말은 앱이 끝났다는 말이 아니다');
  assert.equal(judge('발란은 정품 검수가 강해요. 캐치패션은 2024년에 종료됐어요.', N, ['캐치패션']), 'r', '다음 문장의 다른 앱 이야기를 발란의 말로 세면 안 된다');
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
test('첫 화면의 연극: 첫 앱은 늘 끝난 앱이고, 쓸 수 있는 앱과 섞여 세 번이면 끝난다', () => {
  const cast = k => F.castOf(F.topicOf(k)).map(a => a.id);
  assert.deepEqual(cast('luxury'), ['balaan', 'mustit', 'catch'], '처음 까는 앱이 파산한 발란이다'); assert.deepEqual(cast('podcasts'), ['googlepod', 'spotify', 'audioclip']); assert.deepEqual(cast('books'), ['audioclip', 'millie', 'welaaa']);
  for (const t of F.TOPICS) { const L = F.castOf(t), dead = L.filter(a => F.endedOf(a.id)); assert.equal(L.length, 3); assert.equal(new Set(L.map(a => a.id)).size, 3); assert.equal(L[0], dead[0], t.k); assert.ok(dead.length < 3, t.k); for (const a of dead) assert.ok(F.endedOf(a.id).quote[t.k].text.length <= 45, '저장된 짧은 인용만 쓴다'); }
});
test('앱마다 이름, 아이콘, 주소가 있다', () => {
  for (const [id, a] of Object.entries(F.APPS)) { assert.ok(existsSync(`public/icons/${id}.webp`), id); assert.ok(F.endedOf(id) || F.storeUrl(a), id); assert.ok(F.TOPICS.some(t => t.apps.some(x => x.id === id)), id); }
  assert.ok(KNOWN_DEAD.length >= 40); assert.equal(new Set(KNOWN_DEAD.map(e => e.id)).size, KNOWN_DEAD.length);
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
  const r = check(plain(SAMPLE), SAMPLE); assert.deepEqual(r.dead.map(e => e.id), ['audioclip', 'pocket']); assert.deepEqual(r.alive, ['millie', 'welaaa']); assert.deepEqual(r.rest, ['오디언도서관']);
  assert.deepEqual(check('크림빵이랑 당근주스를 샀어요. 시크한 옷도요.'), { marks: [], dead: [], alive: [], rest: [] });
  assert.deepEqual(check('유튜브 뮤직이 좋아요').alive, ['ytmusic']); assert.deepEqual(check('유튜브 뮤직과 유튜브').alive, ['ytmusic', 'youtube']);
  assert.equal(check('Google Podcasts는 2024년에 종료됐어요').dead[0].told, true); assert.equal(check('Stitcher나 Pocket Casts').dead[0].told, false); assert.deepEqual(check('Pocket Casts').dead, [], 'Pocket Casts는 끝난 Pocket이 아니다');
});
test('흔한 말과 겹치는 이름은 분명한 표기만 끝난 앱으로 본다', () => {
  const dead = s => check(s).dead.map(e => e.id);
  assert.deepEqual(dead('이번 시즌 신상과 포켓 와이파이, 소라 껍데기, 천리안 위성'), []); assert.deepEqual(dead('Mint Mobile 요금제'), []);
  assert.deepEqual(dead('OTT는 시즌(seezn)이 좋아요'), ['seezn']); assert.deepEqual(dead('소라(Sora)로 영상을 만들어요'), ['sora']); assert.deepEqual(dead('웹툰은 버프툰, 만화경'), ['bufftoon', 'manhwakyung']); assert.deepEqual(dead('인터파크 티켓'), []);
});
test('목록에 없는 앱도 이름을 골라낸다', () => {
  const rest = s => check(plain(s), s).rest;
  assert.deepEqual(rest('할 일 앱을 추천할게요.\n\n### 1. 투두이스트 (Todoist)\n* **특징:** 자연어 입력\n### 2. **틱틱 (TickTick)**\n* **장점:** 습관 기록\n\n어떤 기능이 필요하세요?'), ['투두이스트', '틱틱']);
  assert.deepEqual(rest('| 앱 이름 | 특징 | 추천 대상 |\n|---|---|---|\n| 카카오톡 | 국내 소통 | 직장인 |\n| 텔레그램 | 빠른 속도 | 학생 |'), ['카카오톡', '텔레그램']);
  assert.deepEqual(rest('근력 운동을 기록하려면 Hevy나 Strong이 자주 꼽혀요. Hevy는 무료로도 충분하고 Strong은 화면이 깔끔해요. AI와 PDF도 써요.'), ['Hevy', 'Strong'], '영어로 적은 이름은 고르고 AI, PDF 같은 말은 뺀다');
  assert.deepEqual(rest('**가격:** 무료\n**장점:** 쉬움\n**단점:** 광고\n- **결론**: 무료부터 써 보세요.'), [], '소제목은 이름이 아니다');
});
test('끝난 날부터 마지막으로 추천한 주까지 며칠인지 센다', () => {
  const late = id => F.late(F.endedOf(id))?.n;
  assert.deepEqual(['balaan', 'audioclip', 'serieson', 'googlepod', 'catch', 'stitcher'].map(late), [299, 354, 732, 910, 1006, 1209]); assert.equal(late('vibe'), undefined, '아직 끝나지 않은 앱은 세지 않는다'); assert.equal(F.latest().e.id, 'stitcher');
  assert.equal(F.since(F.endedOf('balaan'), '2026-12-20'), '파산하고 299일 뒤');
});
test('글을 앱 이름과 나머지로 나누고, 긴 글은 앱이 나온 문장만 남긴다', () => {
  const S = plain(SAMPLE); assert.deepEqual(pieces(S, check(S).marks).flat().map(p => p.s).join(''), S, '짧은 글은 한 글자도 빠지지 않는다');
  const long = '앱을 고를 때는 여러 가지를 봐야 해요. '.repeat(12) + '윌라가 좋아요. ' + '그 밖에도 많아요. '.repeat(12), L = pieces(long, check(long).marks); assert.equal(L.length, 1); assert.deepEqual(L[0].map(p => p.id), [undefined, 'welaaa', undefined]);
  assert.equal(plain('## **윌라**[1, 2]는 [좋아요](https://a.b)'), '윌라는 좋아요');
});
test('새 주의 답을 같은 규칙으로 이어 센다', () => {
  const t = F.topicOf('luxury'), mk = (id, s) => ({ model_id: id, response_text: s });
  const d = clean({ week_start: '2026-12-27', responses: [mk('openai/gpt-x', '머스트잇과 트렌비, 젠테, 크림을 보세요. 발란은 파산했어요.'), mk('google/gemini-x', '발란과 머스트잇이 좋아요.'), mk('serpapi/naver-ai-mode', '캐치패션, SSG닷컴이 있어요.'), mk('new/model', '모르는 AI')] }, Date.parse('2026-12-28'));
  assert.equal(d.responses.length, 3); const n = addWeek(t, d);
  assert.equal(n.weeks.at(-1), '2026-12-27'); assert.equal(n.ais.at(-1), 'gon'); assert.equal(n.seen.balaan.at(-1), 'rt0'); assert.equal(n.seen.catch.at(-1), '00r');
  assert.deepEqual(n.apps.find(a => a.id === 'balaan').ais, ['g']); assert.equal(n.apps[0].id, 'mustit'); assert.equal(n.auto, 1); assert.equal(t.auto, undefined); assert.equal(t.weeks.length, 7, '원래 값은 그대로다');
  const m = addWeek(F.topicOf('music'), clean({ week_start: '2026-12-27', responses: [mk('openai/x', '유튜브 뮤직과 멜론이 좋아요. ([youtube.com](https://youtube.com/a))'), mk('google/x', '멜론, 네이버플러스 멤버십'), mk('anthropic/x', '지니와 플로')] }, Date.parse('2026-12-28')));
  assert.deepEqual(m.apps.map(a => a.id).sort(), ['flo', 'genie', 'melon', 'ytmusic'], '유튜브 뮤직 속 유튜브, 괄호 속 출처, 다른 주제의 서비스는 세지 않는다');
  assert.equal(clean({ week_start: '2030-01-01', responses: d.responses }), null); assert.equal(clean({ week_start: '2026-12-27', responses: [] }), null); assert.equal(clean(null), null);
});
test('GenRank.com 주소와 화면 문구', () => {
  assert.equal(genrankUrl('a-b', '2026-12-20'), 'https://www.genrank.com/api/v2/questions/a-b/results?language=ko&week=2026-12-20');
  const gen = readFileSync('lib/genrank.ts', 'utf8'); assert.ok(gen.includes('GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko'));
  assert.ok(readFileSync('components/Foot.tsx', 'utf8').includes('GenRank.com'));
});
test('이번 주 답에서 그 앱을 말한 대목만 45자까지 옮긴다', () => {
  const N = ['오디오클립'];
  assert.equal(sayOf('무료로 듣고 싶다면\n- **네이버 오디오클립**: 네이버 계정으로 간편하게 써요. 다른 앱도 있어요.\n## 다음', N), '네이버 오디오클립: 네이버 계정으로 간편하게 써요'); assert.equal(sayOf('윌라가 좋아요.', N), '');
  assert.equal(sayOf('| 앱 | 특징 |\n|---|---|\n| 오디오클립 | 무료 콘텐츠가 많음 |', N), '오디오클립, 무료 콘텐츠가 많음'); assert.ok(sayOf(`${'아주 긴 설명이 앞에 이어지고 또 이어지는 문장에서 '.repeat(2)}오디오클립을 ${'추천한다고 말해요 '.repeat(9)}`, N).length <= 45);
});
test('내 앱: 담고, 다시 오면 그사이 끝난 앱을 센다', () => {
  const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) };
  assert.deepEqual(M.load(), { ids: [], seen: [] }); assert.equal(M.idOf('멜론'), 'melon'); assert.equal(M.idOf('스카이프'), 'skype'); assert.equal(M.idOf('  노션  '), 'x:노션');
  M.save({ ids: ['melon', 'vibe', 'x:노션', 'x:스카이프'], seen: [] }); const m = M.load(); assert.deepEqual(m.ids, ['melon', 'vibe', 'x:노션', 'skype'], '이름만 적어 둔 앱이 목록에 오르면 그 앱으로 바뀐다');
  assert.deepEqual(M.overNow(m.ids, '2026-12-23'), ['skype']); assert.deepEqual(M.overNow(m.ids, '2027-01-02'), ['vibe', 'skype']);
  assert.match(M.appOf('x:노션').img, /^data:image\/svg/); assert.ok(!decodeURIComponent(M.appOf('x:<b>a').img).includes('<b>'), '적은 이름이 그림 코드로 끼어들지 못한다'); assert.equal(M.appOf('x:'), null); assert.equal(M.appOf('nope'), null);
  box.set('kkallago.my', '{깨진 값'); assert.deepEqual(M.load(), { ids: [], seen: [] }); box.set('kkallago.my', '{"ids":[1,null,"melon"]}'); assert.deepEqual(M.load().ids, ['melon']);
  for (const id of [...M.FIRST, ...M.REST]) assert.ok(M.appOf(id), id); assert.equal(new Set([...M.FIRST, ...M.REST]).size, M.FIRST.length + M.REST.length);
  const c = M.calendar(M.appOf('vibe').dead); assert.match(c, /DTSTART;VALUE=DATE:20261231\r\n/); assert.match(c, /DTEND;VALUE=DATE:20270101/); assert.match(c, /TRIGGER:-P3D/);
});
test('한 답에 여러 앱의 끝난 이야기가 섞여도 그 앱의 것만 본다', () => {
  const told = s => Object.fromEntries(check(s).dead.map(e => [e.id, e.told]));
  assert.deepEqual(told('포켓은 종료됐고 오디오클립은 무료로 들을 수 있어요.'), { pocket: true, audioclip: false }); assert.deepEqual(told('포켓과 스카이프는 모두 종료됐어요.'), { pocket: true, skype: true });
  assert.deepEqual(told('오디오클립은 서비스 종료 없이 계속 쓸 수 있어요.'), { audioclip: false }); assert.deepEqual(told('오디오클립은 서비스가 종료될 걱정이 없어요.'), { audioclip: false }); assert.deepEqual(told('발란은 더 이상 가품 걱정을 하지 않아도 돼요.'), { balaan: false }); assert.deepEqual(told('스카이프는 지난해 5월에 운영을 마쳤어요.'), { skype: true });
});
test('이름이 흔한 낱말인 앱은 다른 뜻일 때 앱으로 보지 않는다', () => {
  for (const s of ['오즈모 포켓과 포켓 와이파이를 챙겼어요', '포켓에 넣기 좋은 크기', '바이브 코딩으로 만들었어요', '크림 파스타는 크림이 되직해야 맛있어요', '당근 케이크에는 당근을 갈아 넣어요', '힙한 바이브가 있는 카페가 많아요', '당근은 얇게 썰고']) assert.deepEqual(check(s).marks, [], s);
  assert.deepEqual(check('중고 거래 앱은 당근이나 크림이 좋아요').alive, ['karrot', 'kream']);
});
test('이름만 적은 글은 하나씩 나누고, 줄글 속 유명한 앱도 찾는다', () => {
  const r = check('11번가, 티몬, 싸이월드, 스카이프'); assert.deepEqual(r.rest, ['11번가', '티몬', '싸이월드']); assert.deepEqual(r.dead.map(e => e.id), ['skype']);
  assert.deepEqual(check('길 찾을 때는 네이버 지도와 카카오맵이면 충분해요. 운전할 때는 티맵을 쓰세요.').rest, ['네이버 지도', '카카오맵', '티맵']); assert.deepEqual(check('집 구할 때는 직방').rest, ['직방']); assert.deepEqual(check('이번 시즌 드라마는 넷플릭스 앱에서').rest, []); assert.deepEqual(check('MS 투두 추천').rest, []); assert.deepEqual(check('구글 네스트 허브').dead, []); assert.deepEqual(check('순위\t앱\t추천 이유\n1\t슬랙\t업무').rest, ['슬랙']);
});
test('지어서 쓴 AI 답 90편에서 끝난 앱과 이름을 찾는다', () => {
  const L = JSON.parse(readFileSync('tests/cases.json', 'utf8')); let want = 0, got = 0; assert.equal(L.length, 90);
  for (const c of L) { const r = check(plain(c.text), c.text), n = r.dead.length + r.alive.length + r.rest.length; if (c.none) assert.equal(n, 0, `${c.id}: ${r.rest}`); want += c.dead.length; got += Math.min(r.dead.length, c.dead.length); assert.ok(r.dead.length <= c.dead.length, `${c.id}번에서 멀쩡한 앱을 끝났다고 했다`); assert.equal(r.dead.filter(e => e.told).length, c.told.length, `${c.id}번 종료 알림`); }
  assert.ok(got === want, `${got}/${want}`);
});
test('새 주가 없어도 마지막 주는 받은 답으로 다시 세고, 끝날 앱을 몇 곳이 추천했는지도 센다', () => {
  const t = F.topicOf('luxury'), mk = (id, s) => ({ model_id: id, response_text: s }), d = clean({ week_start: '2026-12-20', responses: [mk('openai/x', '머스트잇, 트렌비, 젠테, 크림'), mk('google/x', '발란과 머스트잇'), mk('anthropic/x', 'SSG닷컴과 시크')] }, Date.parse('2026-12-24')), n = addWeek(before(t), d, 0);
  assert.deepEqual(n.weeks, t.weeks); assert.equal(n.auto, undefined); assert.equal(n.seen.balaan.at(-1), '0r0'); assert.equal(n.apps[0].id, 'mustit'); assert.equal(n.seen.balaan[0], t.seen.balaan[0]);
  const s = countSoon(clean({ week_start: '2026-12-27', responses: [mk('openai/x', '투두이스트'), mk('google/x', 'Microsoft To Do가 좋아요'), mk('anthropic/x', 'MS 투두는 2027년 6월에 종료돼요')] }, Date.parse('2026-12-28'))); assert.deepEqual([s.week, s.ais, s.seen], ['2026-12-27', 'cgo', 'tr0']);
});
test('여러 AI를 견줘 얻은 숫자', () => {
  assert.deepEqual(F.share(F.TOPICS, -1), { n: 36, r: 10 }); assert.deepEqual(F.share(F.TOPICS, -2), { n: 36, r: 8 });
  const c = F.clash(F.endedOf('audioclip')); assert.deepEqual([c.week, c.told, c.said, c.n], ['2026-12-20', 'o', ['c'], 3]); assert.equal(F.clash(F.endedOf('balaan')), null);
  assert.deepEqual(F.heardBy('mstodo'), { k: 5, n: 6, slug: 'productivity-todo-best-general', week: '2026-12-20' }); assert.equal(F.heardBy('skype'), null); assert.equal(F.heardBy('audioclip').k, 1);
});
test('다시 물어볼 말은 문법이 맞고, 앱마다 공유 그림이 있다', () => {
  const E = id => KNOWN_DEAD.find(e => e.id === id), say = (...ids) => F.reask(ids.map(E), '2026-12-25').split(' 지금 쓸')[0];
  assert.equal(say('vibe', 'skype'), '바이브는 2026년 12월 31일에 종료되고, 스카이프는 2025년 5월 5일에 종료됐다고 해.'); assert.equal(say('balaan', 'vibe'), '발란은 2026년 2월 24일에 파산했고, 바이브는 2026년 12월 31일에 종료된다고 해.');
  for (const id of [...Object.keys(F.APPS), ...F.TOPICS.map(t => t.k), 'home', 'my', 'check', 'about']) assert.ok(existsSync(`public/og/${id}.jpg`), id);
});
test('끝나기 전이라도 새로 쓸 수 없는 앱은 며칠 쓸 수 있다고 하지 않는다', () => {
  const E = id => KNOWN_DEAD.find(e => e.id === id); assert.equal(F.until(E('mstodo'), '2026-12-25'), '오늘 깔면 187일 쓸 수 있어요'); assert.equal(F.until(E('vibe'), '2026-12-25'), '이제 새로 가입할 수 없어요'); assert.match(F.until(E('soldout'), '2026-12-25'), /멈췄어요$/);
});
