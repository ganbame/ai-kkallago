import { expect, test } from '@playwright/test';
const phone = { width: 390, height: 760 };
for (const [n, size] of Object.entries({ phone, small: { width: 360, height: 640 }, wide: { width: 1440, height: 900 } })) test(`첫 화면: 앱이 떨어지고 이름이 적힌다 (${n})`, async ({ page }) => {
  const bad: string[] = []; page.on('console', m => m.type() === 'error' && bad.push(m.text())); page.on('pageerror', e => bad.push(String(e)));
  await page.setViewportSize(size); await page.goto('/'); await expect(page.locator('h1')).toContainText('15개 중 2개는 끝난 앱');
  await expect(page.locator('[data-tag=balaan]')).toHaveClass(/on/, { timeout: 9000 }); await page.waitForTimeout(2500);
  const [icon, tag, box] = await Promise.all(['[data-app=balaan] img', '[data-tag=balaan]', '.stage'].map(s => page.locator(s).first().boundingBox()));
  expect(icon!.y + icon!.height).toBeLessThanOrEqual(tag!.y + 12); expect(tag!.y + tag!.height).toBeLessThanOrEqual(box!.y + box!.height); await expect(page.locator('.cap')).toContainText('발란, 파산하고 299일 뒤에도 제미나이가 추천했어요'); await expect(page.locator('.cap .what')).toContainText('끝난 앱인지 찾아 줘요'); await expect(page.locator('.cap a').first()).toHaveAttribute('href', /genrank\.com\/ko-kr\/q\//);
  const turn = await page.locator('[data-app=balaan]').evaluate(e => { const m = new DOMMatrix(e.style.transform); return Math.abs(Math.atan2(m.b, m.a)); }); expect(turn).toBeLessThan(0.05); // 이름이 바로 읽히게 선다
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0); expect(bad).toEqual([]);
});
test('주제를 바꾸면 주소와 앱이 바뀌고, 뒤로 가면 돌아온다', async ({ page }) => {
  await page.goto('/'); await page.locator('.tabs').getByRole('link', { name: '팟캐스트', exact: true }).click(); await expect(page).toHaveURL(/\/podcasts$/); await expect(page.locator('h1')).toHaveCount(1); await expect(page.locator('h1')).toContainText('12개 중 3개는'); await page.goBack(); await expect(page.locator('h1').last()).toContainText('15개 중 2개는');
});
test('앱을 누르면 이야기가 펼쳐지고 Esc로 닫힌다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await page.locator('[data-app=balaan]').click(); const d = page.getByRole('dialog', { name: '발란' }); await expect(d).toBeVisible(); await expect(page).toHaveURL(/\/app\/balaan$/); await expect(d).toContainText('네이버 AI 탭은'); await expect(d).toContainText('답 50편 중 22편이 추천했고'); await expect(page).toHaveTitle(/발란, 아직 쓸 수 있나요/);
  await page.keyboard.press('Escape'); await expect(d).toBeHidden(); await expect(page).toHaveURL(/\/$/); await page.locator('.under a[href="/app/audioclip"]').click(); await expect(page.getByRole('dialog', { name: '오디오클립' })).toBeVisible(); await page.goBack(); await expect(page.getByRole('dialog')).toBeHidden();
});
test('떨어진 앱을 던지면 그 자리에 남고, 누른 것으로 치지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 }); await page.goto('/'); await expect(page.locator('[data-tag=catch]')).toHaveClass(/on/, { timeout: 9000 }); await page.waitForTimeout(900); const at = async () => (await page.locator('[data-app=balaan] img').boundingBox())!, a = await at();
  await page.mouse.move(a.x + 30, a.y + 30); await page.mouse.down(); await page.mouse.move(a.x - 120, a.y - 160, { steps: 8 }); await page.mouse.move(a.x - 260, a.y - 120, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(2600); const b = await at(); expect(a.x - b.x).toBeGreaterThan(80); expect(Math.abs(b.y + b.height - a.y - a.height)).toBeLessThan(12); await expect(page.getByRole('dialog')).toBeHidden();
});
test('키보드만으로 앱을 열고 닫으면 그 앱으로 돌아온다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await page.waitForTimeout(1200); await page.locator('[data-app=kream]').focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog', { name: '크림' })).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('[data-app=kream]')).toBeFocused();
});
test('받은 답을 넣으면 끝난 앱을 찾고, 다시 물어볼 말을 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await page.goto('/check'); await page.fill('#paste', '오디오북은 윌라와 오디오클립이 좋아요.'); await page.getByRole('button', { name: '끝난 앱 찾기' }).click();
  await expect(page.locator('.mine h3')).toHaveText('앱 2개 중 1개는 끝난 앱'); await expect(page.locator('.mine')).toHaveClass(/gone/); await expect(page.locator('.found li')).toHaveCount(2); await page.getByRole('button', { name: /복사하기/ }).click(); await expect(page.getByRole('button', { name: '복사했어요' })).toBeVisible(); expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('오디오클립은 2025년 12월 31일에 종료됐다고 해');
  await page.fill('#paste', '없는앱'); await page.getByRole('button', { name: '끝난 앱 찾기' }).click(); await expect(page.locator('.out')).toContainText('직접 확인해 볼 이름 1개'); await expect(page.getByRole('link', { name: '없는앱 종료 소식 찾기' })).toBeVisible();
});
test('목록에 없는 앱도 이름을 찾아 스토어로 이어 준다', async ({ page }) => {
  await page.setViewportSize(phone); await page.goto('/check');
  await page.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', '메신저 앱을 골라 봤어요\n시그널: 보안\n라인: 일본 친구'); d.setData('text/html', '<p>메신저 앱을 골라 봤어요</p><ul><li><strong>시그널 (Signal)</strong>: 보안</li><li><strong>라인 (LINE)</strong>: 일본 친구</li></ul>'); document.querySelector('#paste')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  await expect(page.locator('.rest li b')).toHaveText(['시그널', '라인']); await expect(page.getByRole('link', { name: '시그널 스토어에서 찾기' })).toHaveAttribute('href', /play\.google\.com\/store\/search\?.*%EC%8B%9C%EA%B7%B8%EB%84%90/); await expect(page.locator('.reask p')).toContainText('시그널, 라인은 지금 쓸 수 있는 앱인지');
});
test('GenRank.com에 새 주가 나오면 이어 세고, 못 받으면 저장한 값을 쓴다', async ({ page }) => {
  await page.goto('http://localhost:4402/luxury'); await expect(page.locator('h1')).toContainText('6개 중 1개는'); await expect(page.locator('.soon h2')).toContainText('AI 3곳 중 2곳이 추천한 앱이'); await expect(page.locator('.soon .lead')).toContainText('1곳만 끝난다고 알려 줬어요'); await expect(page.locator('.under h2')).toContainText('1,209일'); await expect(page.locator('.under header')).toContainText('66번 추천했어요. 최근 1주는 자동으로 셌어요'); await expect(page.locator('.foot')).toContainText('2026년 12월 27일에 시작한 주까지'); await expect(page.locator('.foot')).toContainText('확인했어요');
  await page.goto('http://localhost:4401/luxury'); await expect(page.locator('.foot')).toContainText('2026년 12월 20일에 시작한 주까지'); await expect(page.locator('.foot')).not.toContainText('확인했어요');
});
test('앱마다 자기 주소, 제목, 공유 그림이 있다', async ({ page, request }) => {
  await page.goto('/app/audioclip'); await expect(page).toHaveTitle(/오디오클립, 아직 쓸 수 있나요/); await expect(page.locator('h1')).toHaveCount(1); const og = await page.locator('meta[property="og:image"]').getAttribute('content'); expect((await request.get(new URL(og!).pathname)).status()).toBe(200);
  expect((await request.get('/app/none')).status()).toBe(404); expect(await (await request.get('/sitemap.xml')).text()).toContain('/app/balaan');
});
test('첫 화면에서 바로 붙여 넣으면 결과까지 간다', async ({ page }) => {
  await page.setViewportSize(phone); await page.goto('/'); const box = page.locator('.quick textarea'); await expect(box).toBeInViewport(); await box.fill('오디오북은 윌라와 오디오클립이 좋아요.'); await box.press('Enter');
  await expect(page.locator('.mine h3')).toHaveText('앱 2개 중 1개는 끝난 앱'); await expect(page.locator('.mine h3')).toBeInViewport(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});
test('쓰는 앱을 고르면 끝난 앱이 떨어지고, 다시 오면 내 앱부터 보인다', async ({ page }) => {
  await page.setViewportSize(phone); await page.goto('/my'); await page.getByRole('link', { name: '쓰는 앱 고르기' }).click();
  for (const n of ['유튜브', '멜론', '바이브', '오디오클립']) await page.locator('.grid').getByRole('button', { name: n, exact: true }).click(); await page.getByLabel('없는 앱은 이름을 적어 주세요').fill('노션'); await page.getByRole('button', { name: '담기', exact: true }).click(); await expect(page.locator('.bar')).toContainText('5개 골랐어요');
  await page.getByRole('button', { name: '끝난 앱 보기' }).click(); await expect(page.locator('h1').last()).toContainText('5개 중에서 2개는 끝났거나 끝나는 앱'); await expect(page.locator('.scene').last().locator('[data-tag=audioclip]')).toHaveClass(/on/, { timeout: 9000 });
  const cal = page.locator('#pick .cal'); await expect(cal).toHaveAttribute('href', '/api/cal/vibe'); const ics = await page.request.get('/api/cal/vibe'); expect(ics.headers()['content-type']).toContain('text/calendar'); expect(await ics.text()).toContain('DTSTART;VALUE=DATE:20261231'); await page.goto('/'); await expect(page.locator('h1').last()).toContainText('내가 쓰는 앱 5개'); await page.getByRole('link', { name: '명품', exact: true }).click(); await expect(page.locator('h1').last()).toContainText('15개 중 2개는');
  await page.evaluate(() => localStorage.setItem('kkallago.my', JSON.stringify({ ids: ['melon', 'audioclip'], seen: [] }))); await page.goto('/'); await expect(page.locator('.ask').last()).toHaveText('지난번 뒤로 앱 1개가 끝났어요');
});
test('이번 주 AI 답을 GenRank.com에서 받아 보여 주고, 늦거나 못 받으면 알린다', async ({ page }) => {
  await page.goto('http://localhost:4402/app/balaan'); await expect(page.locator('.now li')).toHaveCount(2); await expect(page.locator('.now')).toContainText('발란과 머스트잇, 트렌비가 좋아요'); await expect(page.locator('.now')).toContainText('끝났다고 알림');
  await page.goto('http://localhost:4401/app/balaan'); await expect(page.locator('.now')).toContainText('지금은 GenRank.com에서 답을 받지 못했어요'); await page.route('**/api/said/*', async r => { await new Promise(f => setTimeout(f, 5200)); await r.fulfill({ json: { ok: true, said: [{ k: 'luxury', week: '2026-12-20', rows: [{ ai: 'c', m: '0', text: '' }] }] } }).catch(() => {}); });
  await page.getByRole('button', { name: '다시 받기' }).click(); await expect(page.locator('.now')).toContainText('답을 받고 있어요'); await expect(page.locator('.now')).toContainText('응답이 늦어지고 있어요', { timeout: 6000 }); await expect(page.locator('.now')).toContainText('이번 주에는 이 앱을 말한 AI가 없어요', { timeout: 6000 });
  await page.goto('http://localhost:4401/luxury'); await expect(page.locator('.fresh')).toContainText(/지금은 새 답을 받지 못했어요\. 12월\s20일 주까지 받아 둔 답이에요/);
});
test('붙여 넣은 답의 앱을 내 앱에 담으면 내 앱 화면으로 이어진다', async ({ page }) => {
  await page.setViewportSize(phone); await page.goto('/check'); await page.getByRole('button', { name: '예시로 해보기' }).click(); await page.getByRole('button', { name: '이 앱 4개를 내 앱에 담기' }).click(); await page.getByRole('link', { name: '내 앱 보기' }).click();
  await expect(page).toHaveURL(/\/my$/); await expect(page.locator('h1').last()).toContainText('내가 쓰는 앱 4개');
});
test('낮은 화면에서도 제목과 입력 칸이 앱 아이콘과 겹치지 않는다', async ({ page }) => {
  for (const [width, height] of [[320, 640], [390, 844], [844, 390], [1366, 650]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); await expect(page.locator('.scene').last().locator('[data-tag=balaan]')).toHaveClass(/on/, { timeout: 9000 }); await page.waitForTimeout(1200);
    const hit = await page.evaluate(() => { const S = [...document.querySelectorAll('.scene')].at(-1)!, T = [S.querySelector('h1')!, S.querySelector('.quick')!].map(e => { const g = document.createRange(); g.selectNodeContents(e); return (e.matches('h1') ? g : e).getBoundingClientRect(); }); return [...S.querySelectorAll('[data-app] img')].filter(e => { const r = e.getBoundingClientRect(); return T.some(t => Math.min(r.right, t.right) - Math.max(r.left, t.left) > 6 && Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 6); }).map(e => e.closest('[data-app]')!.getAttribute('data-app')); });
    expect(hit, `${width}x${height}`).toEqual([]);
  }
});
test('코드가 오기 전에도 제목과 입력 칸이 보이고, 코드가 온 뒤에 자리가 튀지 않는다', async ({ page, context }) => {
  const at = (p: typeof page) => p.locator('.title h1').last().evaluate(e => e.getBoundingClientRect().y);
  for (const [width, height] of [[360, 800], [390, 760], [390, 844], [1440, 900]]) {
    const bare = await context.newPage(); await bare.setViewportSize({ width, height }); await bare.route('**/*.js', r => r.abort()); await bare.goto('/'); await expect(bare.locator('.title h1')).toBeVisible(); await expect(bare.locator('.quick')).toBeVisible(); await bare.waitForTimeout(400); const before = await at(bare); await bare.close();
    await page.setViewportSize({ width, height }); await page.goto('/'); await page.waitForTimeout(1200); expect(Math.abs(before - (await at(page))), `${width}x${height}`).toBeLessThan(4);
  }
});
test('글꼴은 한 파일만 먼저 받고, 사이트에 적힌 글자가 모두 들어 있다', async ({ page }) => {
  const got: string[] = []; page.on('request', r => { if (r.url().endsWith('.woff2')) got.push(r.url()); }); await page.goto('/'); await page.waitForTimeout(2500); expect(got.length).toBe(1); await page.goto('/about'); await page.waitForTimeout(7500); expect(new Set(got).size).toBe(1);
  await page.goto('/check'); await page.locator('#paste').fill('쀍뚫 뷁'); await expect.poll(() => new Set(got).size).toBeGreaterThan(1);
});
test('앱이 도는 동안 크기를 다시 재지 않는다', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('[data-tag=balaan]')).toHaveClass(/on/, { timeout: 9000 }); await page.waitForTimeout(2500);
  expect(await page.evaluate(async () => { let n = 0; for (const k of ['offsetWidth', 'offsetHeight', 'offsetTop']) { const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)!; Object.defineProperty(HTMLElement.prototype, k, { ...d, get() { n++; return d.get!.call(this); } }); } await new Promise(f => setTimeout(f, 700)); return n; })).toBe(0);
});
test('붙여 넣을 답이 없어도 첫 화면에서 예시로 바로 해볼 수 있다', async ({ page }) => {
  await page.setViewportSize(phone); await page.goto('/'); await expect(page.locator('.hint')).toBeInViewport(); await expect(page.locator('.hint')).toContainText('붙여 넣기'); await page.locator('.quick button').click();
  await expect(page.locator('.mine h3')).toContainText('끝난 앱 2개를 찾았어요'); await expect(page.locator('.demo')).toBeInViewport(); await page.getByRole('button', { name: '내 답 넣기' }).click(); await expect(page.locator('#paste')).toBeFocused(); await expect(page.locator('#paste')).toHaveValue(''); await expect(page.locator('.mine')).toHaveCount(0);
  await page.locator('#paste').fill('윌라와 오디오클립'); await page.getByRole('button', { name: '끝난 앱 찾기' }).click(); await expect(page.locator('.mine h3')).toBeVisible(); await expect(page.locator('.demo')).toHaveCount(0);
});
test('안내 글은 입력 칸을 넘지 않고, 글을 적으면 사라진다', async ({ page }) => {
  for (const width of [320, 360, 390, 1440]) { await page.setViewportSize({ width, height: 844 }); await page.goto('/'); const h = (await page.locator('.hint').last().boundingBox())!, b = (await page.locator('.quick button').last().boundingBox())!; expect(h.x + h.width, String(width)).toBeLessThanOrEqual(b.x); }
  await page.locator('.quick textarea').fill('멜론'); await expect(page.locator('.hint')).toBeHidden();
});
test('내 앱을 몇 개만 담으면 한 줄로 모이고, 끝난 앱은 그대로 떨어진다', async ({ page }) => {
  await page.setViewportSize(phone);
  for (const ids of [['melon'], ['millie', 'welaaa', 'audioclip', 'pocket'], ['youtube', 'melon', 'vibe', 'karrot', 'netflix', 'audioclip', 'pocket']]) {
    await page.goto('/about'); await page.evaluate(v => localStorage.setItem('kkallago.my', v), JSON.stringify({ ids, seen: [] })); await page.goto('/my'); await page.waitForTimeout(7000);
    const box = await page.evaluate(() => { const S = [...document.querySelectorAll('.scene')].at(-1)!, t = S.querySelector('h1')!.getBoundingClientRect(); return { top: t.top, live: [...S.querySelectorAll('.app:not(.fell) img')].map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, y: r.top + r.height / 2 }; }).sort((a, b) => a.l - b.l), fell: S.querySelectorAll('.tag.on').length }; });
    expect(box.fell).toBe(ids.filter(x => ['audioclip', 'pocket', 'vibe'].includes(x)).length); expect(box.live[0].l).toBeGreaterThanOrEqual(0); expect(box.live.at(-1)!.r).toBeLessThanOrEqual(390); for (const [i, a] of box.live.entries()) { expect(a.b).toBeLessThan(box.top); if (i) expect(a.l).toBeGreaterThan(box.live[i - 1].r); expect(Math.abs(a.y - box.live[0].y)).toBeLessThan(12); }
  }
});
test('앞으로 끝나는 앱과 숫자마다 GenRank.com 원문이 이어진다', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('.soon h2')).toContainText('AI 6곳 중 5곳이 추천한 앱이'); await expect(page.locator('.soon .lead a')).toHaveAttribute('href', /genrank\.com\/ko-kr\/q\/productivity-todo-best-general$/);
  await expect(page.locator('.under li .origin a')).toHaveCount(9); await expect(page.locator('.piles .why')).toContainText('7편 중 6편'); for (const a of await page.locator('.origin a').all()) await expect(a).toHaveAttribute('href', /^https:\/\/www\.genrank\.com\/ko-kr\/q\//);
  await page.goto('/check'); await page.fill('#paste', '할 일은 Microsoft To Do, 책은 오디오클립과 윌라'); await page.getByRole('button', { name: '끝난 앱 찾기' }).click(); await expect(page.locator('.mine h3')).toContainText('앱 3개 중 2개는 끝났거나 곧 끝나는 앱'); await expect(page.locator('.found li').first()).toContainText('AI 6곳 중 5곳이 추천했어요'); await expect(page.getByRole('link', { name: '같은 질문에 많이 나온 밀리의서재 보기' })).toBeVisible();
});
test('서버가 그린 화면에도 이번 주 답이 들어 있고, 홈 화면 아이콘이 있다', async ({ request }) => {
  const html = await (await request.get('http://localhost:4402/app/balaan')).text(); expect(html).toContain('발란과 머스트잇, 트렌비가 좋아요'); expect(html).not.toContain('AI 답을 받고 있어요');
  expect((await request.get('/manifest.webmanifest')).status()).toBe(200); expect((await request.get('/icon-192.png')).status()).toBe(200); expect((await request.get('/api/cal/none')).status()).toBe(404);
});
test('앱 이름이 없는 글을 넣으면 찾지 못했다고 알린다', async ({ page }) => {
  await page.goto('/check'); await page.fill('#paste', '오늘 날씨가 참 맑아요. 산책하기 좋겠어요.'); await page.getByRole('button', { name: '끝난 앱 찾기' }).click(); await expect(page.locator('.out')).toContainText('앱 이름을 찾지 못했어요'); await expect(page.locator('.next')).toContainText('앱 이름만 적어서 다시 찾아보세요');
});
