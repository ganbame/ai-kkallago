import { expect, test, type Page } from '@playwright/test';
const KEY = 'kkallago.guess', sec = (p: Page) => p.locator('#guess'), hit = (p: Page, n: string | RegExp) => sec(p).getByRole('button', { name: n }).click();
const saved = JSON.stringify({ tried: true, now: { base: '2026-12-20', id: 'balaan', ais: 'cgovnb', picks: 'gn' }, hit: 2, all: 6 });
test('이번 주로 채점해 보고, 다음 주를 골라 두면 다시 와도 남아 있다', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/'); await expect(sec(page).locator('h2')).toContainText('파산한 발란'); await expect(sec(page).getByRole('button', { name: '채점하기' })).toBeDisabled();
  await hit(page, /^네이버 AI 탭/); await hit(page, /^클로드/); await hit(page, '채점하기'); await expect(sec(page).locator('h2')).toHaveText('AI 6곳 중 4곳이 발란을 추천했어요'); await expect(sec(page)).toContainText('6곳 중 2곳 맞혔어요'); await expect(sec(page).locator('h2')).toHaveCSS('opacity', '1');
  await hit(page, '다음 주도 맞히기'); await expect(sec(page).locator('[aria-pressed=true]')).toHaveCount(0); await hit(page, /^제미나이/); await hit(page, '골라 두기'); await expect(sec(page)).toContainText('12월 27일 주 답으로 채점해요');
  await page.reload(); await expect(sec(page)).toContainText('12월 27일 주 답으로 채점해요'); await expect(sec(page).locator('.slot-in.on')).toHaveCount(1); await expect(page.locator('.news')).toHaveCount(0);
  await hit(page, '고치기'); await hit(page, /^네이버 AI 탭/); await hit(page, '골라 두기'); await expect(sec(page).locator('.slot-in.on')).toHaveCount(2);
  const ics = await request.get((await sec(page).getByRole('link', { name: '캘린더에 넣기' }).getAttribute('href'))!); expect(ics.headers()['content-type']).toContain('text/calendar'); expect(await ics.text()).toMatch(/URL:\S+\/#guess=2026-12-20\.balaan\.cgovnb\.gn/); expect((await request.get('/api/remind/2026-12-28')).status()).toBe(404);
});
for (const mine of [false, true]) test(`새 주가 나온 뒤 다시 오면 맨 위에서 알려 주고 채점한다${mine ? ' (내 앱부터 보는 사람)' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('http://localhost:4402/about'); await page.evaluate(([k, v, m]) => { localStorage.setItem(k, v); if (m) localStorage.setItem('kkallago.my', m); }, [KEY, saved, mine ? '{"ids":["melon"],"seen":[]}' : '']); await page.goto('http://localhost:4402/');
  await expect(page.locator('.news')).toBeInViewport({ ratio: 1 }); if (!mine) await expect(page.locator('.quick')).toBeInViewport({ ratio: 1 }); await page.locator('.news').click();
  await expect(sec(page).locator('h2')).toHaveText('AI 3곳 중 1곳이 발란을 추천했어요'); await expect(sec(page).locator('h2')).toBeInViewport(); await expect(sec(page)).toContainText('지금까지 9번 중 5번'); await expect(sec(page).getByText('답 없음')).toHaveCount(3); await expect(sec(page)).toContainText('답이 나온 3곳 중 3곳 맞혔어요');
  await page.reload(); await expect(sec(page).locator('h2')).toHaveText('AI 3곳 중 1곳이 발란을 추천했어요'); await expect(page.locator('.news')).toHaveCount(0); // 본 결과는 다시 알리지 않는다
  await hit(page, '다음 주도 맞히기'); await expect(sec(page).locator('h2')).toContainText('오디오클립을'); expect(JSON.parse((await page.evaluate(k => localStorage.getItem(k), KEY))!)).toEqual({ tried: true, hit: 5, all: 9 });
});
test('맞히기: 320px에서 넘치지 않고, 키보드로도 되고, 움직임 줄이기에서는 바로 나온다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 320, height: 640 }); await page.goto('/'); await sec(page).getByRole('button', { name: /^챗GPT/ }).focus(); await page.keyboard.press('Space'); await sec(page).getByRole('button', { name: '채점하기' }).focus(); await page.keyboard.press('Enter');
  await expect(sec(page).locator('h2')).toBeFocused(); await expect(sec(page).locator('h2')).toHaveText('AI 6곳 중 4곳이 발란을 추천했어요'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect(await sec(page).locator('b').evaluateAll(L => L.every(e => e.scrollWidth <= e.parentElement!.clientWidth + 1))).toBe(true);
});
test('저장한 값이 없는 브라우저에서 캘린더 주소로 열어도 채점한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('http://localhost:4402/#guess=2026-12-20.balaan.cgovnb.gn'); await expect(sec(page).locator('h2')).toBeInViewport(); await expect(sec(page)).toContainText('답이 나온 3곳 중 3곳 맞혔어요'); await expect(page).toHaveURL(/#guess$/);
});
