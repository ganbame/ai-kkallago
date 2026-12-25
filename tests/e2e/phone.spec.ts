import { expect, test } from '@playwright/test';
// 작은 휴대폰에서 잘리거나 겹치는 곳이 없는지 본다
const SIX = '추천 앱이에요.\n- 오디오클립: 오디오북\n- 발란: 명품\n- 캐치패션: 명품 비교\n- 스티처: 팟캐스트\n- 시리즈온: 영화\n- 포켓: 나중에 읽기';
for (const width of [320, 360, 390]) test(`휴대폰 폭 ${width}: 글과 단추가 화면 밖으로 나가지 않는다`, async ({ page }) => {
  await page.setViewportSize({ width, height: 700 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/luxury', '/my', '/check', '/app/audioclip', '/app/millie', '/about']) {
    await page.goto(path); if (path === '/my') await page.getByRole('button', { name: '앱 더 보기' }).click(); if (path === '/check') await page.getByRole('button', { name: '예시로 해보기' }).click(); await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await page.waitForTimeout(300);
    const out = await page.evaluate(() => [...document.querySelectorAll('main > :not(:first-child), main .pick, main .check, main .info, footer')].flatMap(s => [...s.querySelectorAll('a, b, p, button, h2, h3, img, td, th')]).filter(e => { if (e.closest('.mine, .sr, dialog') || getComputedStyle(e).visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 1 && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.textContent!.slice(0, 30)));
    expect(out, path).toEqual([]);
  }
});
for (const width of [320, 390]) test(`끝난 앱이 여섯 개여도 바닥에서 겹치지 않고 화면 안에 선다 (${width})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 760 }); await page.goto('/check'); await page.fill('#paste', SIX); await page.getByRole('button', { name: '끝난 앱 찾기' }).click(); await expect(page.locator('.mine h3')).toHaveText('앱 6개 모두 끝난 앱'); await expect(page.locator('.mine .tag').first()).toBeHidden();
  const spots = () => page.evaluate(() => [...document.querySelectorAll('.mine .app img')].map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right }; }).sort((a, b) => a.l - b.l));
  await expect(page.locator('.mine .app')).toHaveCount(6); await expect.poll(async () => { const L = await spots(); return L[0].l >= 8 && L[5].r <= width - 8 && L.every((b, i) => !i || b.l >= L[i - 1].r - 1); }, { timeout: 15000 }).toBe(true);
});
test('확인하기 단추는 휴대폰에서 위로 올릴 때만 나오고, 누르면 붙여 넣는 칸으로 간다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 }); await page.goto('/luxury'); const to = (top: number) => page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top), dock = page.locator('.dock');
  await to(1800); await page.waitForTimeout(300); await expect(dock).not.toHaveClass(/on/); await to(1600); await expect(dock).toHaveClass(/on/); await dock.getByRole('button').click(); await expect(page.locator('#paste')).toBeInViewport(); await expect(dock).not.toHaveClass(/on/);
});
test('근거는 접혀 있다가 누르면 센 방법과 GenRank.com 원문이 나온다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/luxury');
  for (const [box, text] of [['.under', '65번 추천했어요'], ['.piles', '처음 4주만 잰'], ['.soon', '끝난다고 알려 준 곳은 없었어요']]) {
    const why = page.locator(`${box} .whys`); await expect(why.getByText(text)).toBeHidden(); await why.locator('summary').click(); await expect(why.getByText(text)).toBeVisible(); await expect(why.locator('a[href*="genrank.com"]').first()).toBeVisible();
  }
});
