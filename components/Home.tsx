'use client';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { APPS, SOON, endedOf, fullName, topicFor, topicOf, type AppId, type Soon as S, type Topic } from '../lib/facts.ts';
import { appMeta, homeMeta, titleOf, topicMeta } from '../lib/meta.ts';
import { MY, appOf, load, overNow, save } from '../lib/my.ts';
import { AppInfo } from './AppInfo.tsx';
import { Buried } from './Buried.tsx';
import { Check, type Given } from './Check.tsx';
import { Dock } from './Dock.tsx';
import { Foot } from './Foot.tsx';
import { Guess } from './Guess.tsx';
import { Pick } from './My.tsx';
import { Piles } from './Piles.tsx';
import { Soon } from './Soon.tsx';
import { Stage, calmNow, type My } from './Stage.tsx';

const read = () => { const p = (location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname).split('/').filter(Boolean); return { app: p[0] === 'app' && p[1] in APPS ? (p[1] as AppId) : null, k: p[0] === 'my' ? 'my' : topicOf(p[0] ?? '')?.k, home: !p.length }; };
export const HASH = { on: false }; // 한 파일로 묶은 미리 보기에서는 주소 대신 #/를 쓴다
const go = (p: string) => history.pushState(null, '', HASH.on ? `#${p}` : p);
const EASE = 'cubic-bezier(.2, .8, .2, 1)';

export function Home({ topics: given, soon = SOON, first, today, checkedAt }: { topics: Topic[]; soon?: S; first: Topic['k'] | 'my'; today: string; checkedAt?: string }) {
  const [topics, setTopics] = useState(given), [k, setK] = useState<string>(first), [my, setMy] = useState<My>({ ids: [], news: 0, rev: 0 }), [ask, setAsk] = useState<Given>(), start = useRef<string>(first), [app, setApp] = useState<AppId | null>(null), [kept, setKept] = useState<AppId | null>(null), dlg = useRef<HTMLDialogElement>(null), from = useRef<HTMLElement | null>(null), own = useRef(false), t = topics.find(x => x.k === k) ?? topics[0], c = k === 'my' ? MY : t.c, show = app ?? kept;
  const pick = useCallback((n: string) => { setK(n); go(`/${n}`); }, []);
  // 담아 둔 앱이 있으면 첫 화면을 내 앱으로 연다. 지난번에는 살아 있었는데 그사이 끝난 앱이 몇 개인지도 센다
  useEffect(() => { const m = load(); if (!m.ids.length) return; const over = overNow(m.ids, today); setMy({ ids: m.ids, news: over.filter(id => !m.seen.includes(id)).length, rev: 1 }); save({ ids: m.ids, seen: over }); if (read().home) { start.current = 'my'; setK('my'); } }, [today]);
  const keep = useCallback((ids: string[]) => { save({ ids, seen: overNow(ids, today) }); setMy(o => ({ ids, news: 0, rev: o.rev + 1 })); }, [today]);
  const add = useCallback((ids: string[]) => setMy(o => { const all = [...new Set([...o.ids, ...ids])]; save({ ids: all, seen: overNow(all, today) }); return { ids: all, news: 0, rev: o.rev + 1 }; }), [today]);
  const run = useCallback((v: string, html?: string) => setAsk(o => ({ v, html, id: (o?.id ?? 0) + 1 })), []);
  const open = useCallback((id: string, el: HTMLElement) => { if (!(id in APPS)) { const a = appOf(id); if (a) window.open(a.href, '_blank', 'noreferrer'); return; } from.current = el.matches('img') ? el : el.querySelector('img') ?? el; own.current = true; setKept(id as AppId); setApp(id as AppId); go(`/app/${id}`); }, []);
  const close = useCallback(() => { if (own.current) history.back(); else { setApp(null); go(`/${k}`); } }, [k]);
  useEffect(() => { const sync = () => { const r = read(); if (r.k) setK(r.k); else if (r.home) setK(start.current); if (r.app) setKept(r.app); setApp(r.app); if (!r.app) own.current = false; }; addEventListener('popstate', sync); if (HASH.on && read().app) sync(); return () => removeEventListener('popstate', sync); }, [first]);
  // 주소가 바뀌면 브라우저 제목과 휴대폰 위쪽 색도 따라간다
  useEffect(() => { document.title = app ? titleOf(appMeta(app, today)) : k === 'my' ? '내가 쓰는 앱 가운데 끝난 앱이 있는지 보기' : titleOf(read().home ? homeMeta(today, topics) : topicMeta(t, today)); document.querySelector('meta[name="theme-color"]')?.setAttribute('content', app ? getComputedStyle(dlg.current!.querySelector('.bg')!).backgroundColor : c); document.body.style.background = c; }, [app, k, c, t, today, topics]);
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
  return <div className="site" style={{ '--c': c } as CSSProperties}>
    <main><Stage topics={topics} k={k} pick={pick} today={today} open={open} still={!!app} my={my} run={run} />{k === 'my' ? <Pick ids={my.ids} today={today} onSave={ids => { keep(ids); scrollTo({ top: 0, behavior: calmNow() ? 'auto' : 'smooth' }); }} /> : <Buried topics={topics} today={today} open={open} onNew={setTopics} checkedAt={checkedAt} />}<Guess topics={topics} today={today} look={k === 'my'} onNew={setTopics} />{k !== 'my' && <Piles topics={topics} today={today} />}<Soon soon={soon} today={today} /><Check topics={topics} soon={soon} today={today} open={open} still={!!app} given={ask} onKeep={add} /></main>
    <Foot week={t.weeks.at(-1)!} slug={t.slug} checkedAt={checkedAt} />
    {k !== 'my' && <Dock />}
    <dialog ref={dlg} className="sheet" aria-label={show ? fullName(show) : undefined} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { const el = (e.target as HTMLElement).closest('a[href^="/app/"]'); if (el && !e.metaKey && !e.ctrlKey) { e.preventDefault(); const id = el.getAttribute('href')!.slice(5) as AppId; setKept(id); setApp(id); history.replaceState(null, '', HASH.on ? `#/app/${id}` : `/app/${id}`); } }}>
      <button className="x" onClick={close}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg><span>닫기</span></button>
      {show && <>{['', ' strip'].map(s => <div key={s} className={`bg${endedOf(show) ? ' gone' : ''}${s}`} style={{ '--c': topicFor(show, topics, k).c } as CSSProperties} />)}<AppInfo key={show} id={show} topics={topics} today={today} topic={t.k} /></>}{!show && <div className="bg" />}
    </dialog>
  </div>;
}
