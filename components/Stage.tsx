'use client';
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AIS, APPS, asked, day, deadIn, endedOf, genrank, icon, isOver, since, tag, type Topic } from '../lib/facts.ts';
import { runStage } from '../lib/stage.ts';

export type Open = (id: string, from: HTMLElement) => void;
export type Item = { id: string; n: string; href: string; tag?: string }; // tag가 있으면 끝난 앱
type Line = [string, string]; // 휴대폰에서는 두 조각을 두 줄로 나눈다
export const Words = ({ text, on, from = 0, gap = 60 }: { text: string; on: boolean; from?: number; gap?: number }) => <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className={on ? 'w on' : 'w'} style={{ transitionDelay: on ? `${(from + i) * gap}ms` : '0ms' }}>{w}</span></Fragment>)}</>;
const Say = ({ line, on, gap }: { line: Line; on: boolean; gap: number }) => <><Words text={line[0]} on={on} gap={gap} />{' '}<br className="m" /><Words text={line[1]} on={on} from={line[0].split(' ').length} gap={gap} /></>;

export const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 떨어진 앱의 그림자, 아이콘, 바닥에 적히는 말
export function Props({ items }: { items: Item[] }) {
  const dead = items.filter(a => a.tag);
  return <>{dead.map(a => <i key={a.id} className="shadow" data-shadow={a.id} />)}
    {items.map(a => <a key={a.id} className="app" data-app={a.id} {...(a.tag ? { 'data-dead': '' } : {})} href={a.href} draggable={false}><img src={icon(a.id)} alt="" width={132} height={132} draggable={false} /><span className="nm">{a.n}</span></a>)}
    {dead.map(a => <a key={a.id} className="tag" data-tag={a.id} href={a.href} draggable={false} tabIndex={-1}>{a.n}<b>{a.tag}</b></a>)}</>;
}
function Scene({ t, items, end, action, first, old, still, lit, open, onLand, onTouch }: { t: Topic; items: Item[]; end: Line; action: ReactNode; first: boolean; old: boolean; still: boolean; lit?: string; open: Open; onLand: () => void; onTouch: (id: string) => void }) {
  const el = useRef<HTMLDivElement>(null), ctl = useRef<ReturnType<typeof runStage>>(null), [on, setOn] = useState(false), [hit, setHit] = useState(false), [dark, setDark] = useState(false), [a, q, b] = asked(t.q);
  const fn = useRef({ open, onLand, onTouch }); fn.current = { open, onLand, onTouch };
  useEffect(() => {
    const calm = calmNow(), none = !el.current!.querySelector('[data-dead]'), land = () => { setHit(true); fn.current.onLand(); };
    const words = window.setTimeout(() => { setOn(true); if (calm || none) land(); }, first ? 60 : 460);
    el.current!.setAttribute('data-ready', '');
    ctl.current = runStage(el.current!, { calm, wait: first ? 200 : 620, delay: first ? 1650 : 1900, onOpen: (id, e) => fn.current.open(id, e), onDark: setDark, onHit: land, onTouch: id => fn.current.onTouch(id) });
    return () => { clearTimeout(words); ctl.current?.end(); };
  }, [first]);
  useEffect(() => { ctl.current?.pause(still); }, [still]);
  useEffect(() => { if (lit) ctl.current?.light(lit); }, [lit]);
  return <div ref={el} className={`scene${first ? '' : ' roll'}${dark ? ' dark' : ''}${hit ? ' lit' : ''}`} style={{ '--c': t.c } as CSSProperties} aria-hidden={old || undefined} inert={old || undefined}>
    <div className="paper" /><div className="pool" /><div className="dim" />
    <p className="ask"><span>{a} </span><q>{q}</q><span>{b}</span></p>
    <div className="title"><h1><Say line={['AI가 깔라는', '대로 깔았더니']} on={on} gap={60} />{' '}<br /><Say line={end} on={hit} gap={40} /></h1>{action}</div>
    <Props items={items} />
  </div>;
}
function lines(t: Topic, today: string): Line {
  const n = t.apps.length, dead = deadIn(t); if (!dead.length) return [`${n}개 모두`, '쓸 수 있는 앱'];
  return [`${n}개 중 ${dead.length}개는`, dead.some(a => isOver(endedOf(a.id)!, today)) ? '끝난 앱' : '곧 끝나는 앱'];
}
// 떨어진 앱을 AI가 뭐라고 추천했는지, 영화 자막처럼 무대 아래에 뜬다
function Caption({ t, id, on }: { t: Topic; id?: string; on: boolean }) {
  const e = id ? endedOf(id) : undefined, q = e?.quote[t.k];
  return <div className="cap" aria-live="off">{q ? <p key={e.id}><span className="who"><Words text={`${since(e, q.week)}, ${AIS[q.ai]}`} on={on} gap={40} /></span><q><Words text={`“${q.text}”`} on={on} from={5} gap={40} /></q><a className={on ? 'w on' : 'w'} href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com에서 {day(q.week, false)} 주 원문 보기</a></p>
    : <p><a href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com에서 {day(t.weeks.at(-1)!, false)} 주 원문 보기</a></p>}</div>;
}
export function useAway<T extends HTMLElement>() {
  const box = useRef<T>(null), [away, set] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => set(!e.isIntersecting)); o.observe(box.current!); return () => o.disconnect(); }, []);
  return [box, away] as const;
}
export function Stage({ topics, k, pick, today, open, still }: { topics: Topic[]; k: string; pick: (k: Topic['k']) => void; today: string; open: Open; still: boolean }) {
  const [list, setList] = useState([{ k, id: 0 }]), [box, away] = useAway<HTMLElement>(), now = topics.find(t => t.k === k)!, talk = deadIn(now).filter(a => endedOf(a.id)!.quote[now.k]).map(a => a.id as string);
  const [cap, setCap] = useState<{ k: string; i: number; on: boolean; hands?: boolean }>({ k, i: 0, on: false }), at = cap.k === k ? cap : { k, i: 0, on: false, hands: false }, lit = talk[at.i % Math.max(1, talk.length)];
  useEffect(() => { setList(L => (L.at(-1)!.k === k ? L : [L.at(-1)!, { k, id: L.at(-1)!.id + 1 }])); }, [k]);
  useEffect(() => { if (list.length < 2) return; const id = setTimeout(() => setList(L => L.slice(-1)), calmNow() ? 0 : 1300); return () => clearTimeout(id); }, [list]);
  // 자막은 끝난 앱을 한 바퀴만 돌고 멈춘다. 떨어진 앱을 가리키면 그 앱의 자막이 뜬다
  useEffect(() => { if (!at.on || at.hands || at.i >= talk.length || talk.length < 2 || still || away || calmNow()) return; const id = setTimeout(() => setCap({ k, i: at.i + 1, on: true }), 5200); return () => clearTimeout(id); }, [k, at.on, at.i, at.hands, talk.length, still, away]);
  const land = useRef(0); useEffect(() => () => clearTimeout(land.current), [k]);
  return <section ref={box} className="top-screen"><div className="stage">
    <nav className="tabs" aria-label="주제">{topics.map(t => <a key={t.k} href={`/${t.k}`} aria-current={t.k === k ? 'page' : undefined} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pick(t.k); }}>{t.t}</a>)}</nav>
    {list.map(({ k: key, id }, i) => { const t = topics.find(t => t.k === key)!, live = i === list.length - 1; return <Fragment key={id}>{id > 0 && live && <i className="edge" style={{ '--c': t.c } as CSSProperties} />}<Scene t={t} end={lines(t, today)} action={<a className="go" href="#check">내 답에서 끝난 앱 찾기</a>} items={t.apps.map(a => { const e = endedOf(a.id); return { id: a.id, n: APPS[a.id].n, href: `/app/${a.id}`, tag: e && tag(e, today) }; })} first={id === 0} old={!live} open={open} still={still || away} lit={live && at.on ? lit : undefined}
      onLand={() => { if (!live) return; clearTimeout(land.current); land.current = window.setTimeout(() => setCap(c => (c.k === key && c.on ? c : { k: key, i: 0, on: true })), 420); }} onTouch={x => { const n = talk.indexOf(x); if (live && n >= 0) setCap({ k: key, i: n, on: true, hands: true }); }} /></Fragment>; })}
  </div><Caption t={now} id={lit} on={at.on} /></section>;
}
