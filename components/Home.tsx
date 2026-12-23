'use client';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { APPS, endedOf, fullName, topicFor, topicOf, type AppId, type Topic } from '../lib/facts.ts';
import { appMeta, homeMeta, titleOf, topicMeta } from '../lib/meta.ts';
import { AppInfo } from './AppInfo.tsx';
import { Buried } from './Buried.tsx';
import { Check } from './Check.tsx';
import { Foot } from './Foot.tsx';
import { Piles } from './Piles.tsx';
import { Stage, calmNow } from './Stage.tsx';

const read = () => { const p = (location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname).split('/').filter(Boolean); return { app: p[0] === 'app' && p[1] in APPS ? (p[1] as AppId) : null, k: topicOf(p[0] ?? '')?.k, home: !p.length }; };
export const HASH = { on: false }; // 한 파일로 묶은 미리 보기에서는 주소 대신 #/를 쓴다
const go = (p: string) => history.pushState(null, '', HASH.on ? `#${p}` : p);
const EASE = 'cubic-bezier(.2, .8, .2, 1)';

export function Home({ topics, first, today, checkedAt }: { topics: Topic[]; first: Topic['k']; today: string; checkedAt?: string }) {
  const [k, setK] = useState(first), [app, setApp] = useState<AppId | null>(null), [kept, setKept] = useState<AppId | null>(null), dlg = useRef<HTMLDialogElement>(null), from = useRef<HTMLElement | null>(null), own = useRef(false), t = topics.find(x => x.k === k)!, show = app ?? kept;
  const pick = useCallback((n: Topic['k']) => { setK(n); go(`/${n}`); }, []);
  const open = useCallback((id: string, el: HTMLElement) => { from.current = el.matches('img') ? el : el.querySelector('img') ?? el; own.current = true; setKept(id as AppId); setApp(id as AppId); go(`/app/${id}`); }, []);
  const close = useCallback(() => { if (own.current) history.back(); else { setApp(null); go(`/${k}`); } }, [k]);
  useEffect(() => { const sync = () => { const r = read(); if (r.k) setK(r.k); else if (r.home) setK(first); if (r.app) setKept(r.app); setApp(r.app); if (!r.app) own.current = false; }; addEventListener('popstate', sync); if (HASH.on && read().app) sync(); return () => removeEventListener('popstate', sync); }, [first]);
  // 주소가 바뀌면 브라우저 제목과 휴대폰 위쪽 색도 따라간다
  useEffect(() => { document.title = titleOf(app ? appMeta(app, today) : read().home ? homeMeta(today) : topicMeta(t, today)); document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.c); }, [app, t, today]);
  // 누른 아이콘이 창 속의 큰 아이콘 자리까지 날아가고, 닫으면 제자리로 돌아온다
  useEffect(() => {
    const d = dlg.current!, src = from.current, calm = calmNow() || !src?.isConnected, bg = d.querySelector<HTMLElement>('.bg')!, face = d.querySelector<HTMLElement>('.face'), body = [...d.querySelectorAll<HTMLElement>('.info > *:not(.face)')];
    const spot = () => { const r = src!.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { r, at: `${x}px ${y}px`, far: Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20 }; };
    const fly = (back: boolean) => { const { r } = spot(), f = face!.getBoundingClientRect(), turn = getComputedStyle(face!).rotate, w = face!.offsetWidth, dx = r.left + r.width / 2 - f.left - f.width / 2, dy = r.top + r.height / 2 - f.top - f.height / 2, a = { transform: `translate(${dx}px, ${dy}px) scale(${Math.min(r.width, r.height) / w})`, rotate: '0deg' }, b = { transform: 'none', rotate: turn }; return face!.animate(back ? [b, a] : [a, b], { duration: back ? 340 : 460, easing: back ? 'cubic-bezier(.5, 0, .2, 1)' : EASE, fill: 'both' }); };
    if (app) {
      const fresh = !d.open; if (fresh) d.showModal(); d.scrollTop = 0; document.documentElement.classList.add('locked');
      if (!fresh || calm || !face) return; const { at, far } = spot(); src!.style.visibility = 'hidden';
      bg.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${far}px at ${at})` }], { duration: 420, easing: 'cubic-bezier(.3, .5, .3, 1)' }); fly(false).onfinish = e => (e.target as Animation).cancel();
      body.slice(0, 6).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 190 + i * 45, easing: EASE, fill: 'backwards' }));
    } else if (d.open) {
      document.documentElement.classList.remove('locked'); const end = () => { d.close(); if (src) src.style.visibility = ''; d.getAnimations({ subtree: true }).forEach(a => a.cancel()); }; if (calm || !face || face.getAttribute('src') !== src!.getAttribute('src')) return end();
      d.scrollTop = 0; const { at, far } = spot(); body.forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: 'forwards' }));
      bg.animate([{ clipPath: `circle(${far}px at ${at})` }, { clipPath: `circle(0px at ${at})` }], { duration: 340, delay: 60, easing: 'cubic-bezier(.5, 0, .4, 1)', fill: 'both' }); fly(true).onfinish = end;
    }
  }, [app]);
  return <div className="site" style={{ '--c': t.c } as CSSProperties}>
    <main><Stage topics={topics} k={k} pick={pick} today={today} open={open} still={!!app} /><Buried topics={topics} today={today} open={open} /><Piles topics={topics} today={today} /><Check today={today} open={open} still={!!app} /></main>
    <Foot week={t.weeks.at(-1)!} slug={t.slug} checkedAt={checkedAt} />
    <dialog ref={dlg} className="sheet" aria-label={show ? fullName(show) : undefined} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { const el = (e.target as HTMLElement).closest('a[href^="/app/"]'); if (el && !e.metaKey && !e.ctrlKey) { e.preventDefault(); const id = el.getAttribute('href')!.slice(5) as AppId; setKept(id); setApp(id); history.replaceState(null, '', HASH.on ? `#/app/${id}` : `/app/${id}`); } }}>
      <button className="x" onClick={close}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg><span>닫기</span></button>
      {show && <><div className={`bg${endedOf(show) ? ' gone' : ''}`} style={{ '--c': topicFor(show, topics, k).c } as CSSProperties} /><AppInfo key={show} id={show} topics={topics} today={today} topic={k} /></>}{!show && <div className="bg" />}
    </dialog>
  </div>;
}
