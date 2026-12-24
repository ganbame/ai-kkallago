'use client';
import { Fragment, memo, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AIS, APPS, asked, day, dayOf, deadIn, endedOf, eun, genrank, i_, icon, isOver, tag, since, clash, type Ai, type Ended, type Topic } from '../lib/facts.ts';
import { SAMPLE } from '../lib/check.ts';
import { MY, appOf, type MyApp } from '../lib/my.ts';
import { runStage } from '../lib/stage.ts';

export type Open = (id: string, from: HTMLElement) => void;
export type Item = { id: string; n: string; href: string; tag?: string; img?: string }; // tag가 있으면 끝난 앱
type Line = [string, string]; // 휴대폰에서는 두 조각을 두 줄로 나눈다
export const Words = ({ text, on, from = 0, gap = 60 }: { text: string; on: boolean; from?: number; gap?: number }) => <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className={on ? 'w on' : 'w'} style={{ transitionDelay: on ? `${(from + i) * gap}ms` : '0ms' }}>{w}</span></Fragment>)}</>;
const Say = ({ line, on, gap }: { line: Line; on: boolean; gap: number }) => <><Words text={line[0]} on={on} gap={gap} />{' '}<br className="m" /><Words text={line[1]} on={on} from={line[0].split(' ').length} gap={gap} /></>;

export const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 떨어진 앱의 그림자, 아이콘, 바닥에 적히는 말
export function Props({ items }: { items: Item[] }) {
  const dead = items.filter(a => a.tag);
  return <>{dead.map(a => <i key={a.id} className="shadow" data-shadow={a.id} />)}
    {items.map(a => <a key={a.id} className="app" data-app={a.id} {...(a.tag ? { 'data-dead': '' } : {})} href={a.href} draggable={false}><img src={a.img ?? icon(a.id)} alt="" width={132} height={132} draggable={false} /><span className="nm">{a.n}</span></a>)}
    {dead.map(a => <a key={a.id} className="tag" data-tag={a.id} href={a.href} draggable={false} tabIndex={-1}>{a.n}<b>{a.tag}</b></a>)}</>;
}
type View = { c: string; ask: ReactNode; head: Line; end: Line; items: Item[]; action: ReactNode };
function Scene({ v, first, old, still, lit, open, onLand, onTouch }: { v: View; first: boolean; old: boolean; still: boolean; lit?: string; open: Open; onLand: () => void; onTouch: (id: string) => void }) {
  const el = useRef<HTMLDivElement>(null), ctl = useRef<ReturnType<typeof runStage>>(null), [on, setOn] = useState(first), [hit, setHit] = useState(false), [dark, setDark] = useState(false); // 처음 여는 화면의 제목은 코드를 기다리지 않고 바로 보인다
  const fn = useRef({ open, onLand, onTouch }); fn.current = { open, onLand, onTouch };
  useEffect(() => {
    const calm = calmNow(), none = !el.current!.querySelector('[data-dead]'), land = () => { setHit(true); fn.current.onLand(); };
    const words = window.setTimeout(() => { setOn(true); if (calm || none) land(); }, first ? 60 : 460);
    ctl.current = runStage(el.current!, { calm, wait: first ? 200 : 620, delay: first ? 1650 : 1900, onOpen: (id, e) => fn.current.open(id, e), onDark: setDark, onHit: land, onTouch: id => fn.current.onTouch(id) });
    return () => { clearTimeout(words); ctl.current?.end(); };
  }, [first]);
  useEffect(() => { ctl.current?.pause(still); }, [still]);
  useEffect(() => { if (lit) ctl.current?.light(lit); }, [lit]);
  return <div className={first ? 'sheet-in' : 'sheet-in roll'}><div ref={el} className={`scene${dark ? ' dark' : ''}${hit ? ' lit' : ''}`} style={{ '--c': v.c } as CSSProperties} aria-hidden={old || undefined} inert={old || undefined}>
    <div className="paper" /><div className="pool" /><div className="dim" />
    <p className="ask">{v.ask}</p>
    <div className="title"><h1><Say line={v.head} on={on} gap={60} />{' '}<br /><Say line={v.end} on={hit} gap={40} /></h1>{v.action}</div>
    <Props items={v.items} />
  </div></div>;
}
function lines(t: Topic, today: string): Line {
  const n = t.apps.length, dead = deadIn(t); if (!dead.length) return [`${n}개 모두`, '쓸 수 있는 앱'];
  return [`${n}개 중 ${dead.length}개는`, dead.some(a => isOver(endedOf(a.id)!, today)) ? '끝난 앱' : '곧 끝나는 앱'];
}
// 같은 주, 같은 질문에 끝났다고 알려 준 AI가 있으면 그 사실을 함께 적는다
function who(e: Ended, t: Topic, q: { ai: Ai; week: string }) { const c = clash(e); return c && c.week === q.week && c.topic === t.k && c.said.includes(q.ai) ? `${i_(e.n)} 끝났다고 ${i_(AIS[c.told])} 알려 줬는데 ${eun(AIS[q.ai])} 추천했어요` : `${e.n}, ${since(e, q.week)}에도 ${i_(AIS[q.ai])} 추천했어요`; }
// 떨어진 앱을 AI가 뭐라고 추천했는지, 영화 자막처럼 무대 아래에 뜬다
function Caption({ t, id, on, pick }: { t: Topic; id?: string; on: boolean; pick: (k: string) => void }) {
  const e = id ? endedOf(id) : undefined, q = e?.quote[t.k];
  return <div className="cap" aria-live="off">{q ? <p key={e.id}><span className="who"><Words text={who(e, t, q)} on={on} gap={40} /></span><q><Words text={`“${q.text}”`} on={on} from={5} gap={40} /></q><a className={on ? 'w on' : 'w'} href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com에서 {day(q.week, false)} 주 원문 보기</a></p>
    : <p><a href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com에서 {day(t.weeks.at(-1)!, false)} 주 원문 보기</a></p>}<p className="what"><span>AI가 추천한 앱이 <i>이미 </i>끝난 앱인지 찾아 줘요.</span> <a href="/my" onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pick('my'); }}>쓰는 앱 담아 두기</a></p></div>;
}
export function useAway<T extends HTMLElement>() {
  const box = useRef<T>(null), [away, set] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => set(!e.isIntersecting)); o.observe(box.current!); return () => o.disconnect(); }, []);
  return [box, away] as const;
}
// 첫 화면에서 바로 붙여 넣는 칸. 줄바꿈이 남아야 이름을 잘 고르므로 한 줄짜리 textarea를 쓴다
export type Run = (v: string, html?: string) => void;
function Quick({ run }: { run: Run }) {
  const [v, set] = useState(''), id = useId(), el = useRef<HTMLTextAreaElement>(null), go = () => { run(v.trim() ? v : SAMPLE); set(''); }; // 붙여 넣을 답이 없으면 예시 답으로 보여 준다
  return <form className="quick" onSubmit={e => { e.preventDefault(); go(); }}><label className="sr" htmlFor={id}>AI에게 받은 답이나 앱 이름</label>
    <textarea ref={el} id={id} rows={1} value={v} placeholder=" " enterKeyHint="search" autoComplete="off" onChange={e => set(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go(); } }}
      onPaste={e => { const t = e.clipboardData.getData('text'); if (t.length > 20 && !v) { e.preventDefault(); run(t, e.clipboardData.getData('text/html')); } }} /><span className="hint" aria-hidden="true"><span>AI에게 받은 답</span><i>AI 답</i> 붙여 넣기</span><button type="submit">확인</button></form>;
}
function topicView(t: Topic, today: string, run: Run): View {
  const [a, q, b] = asked(t.q);
  return { c: t.c, ask: <><span className="lead-in">{a} </span><q>{q}</q><span className="lead-out">{b}</span></>, head: ['AI가 깔라는', '대로 깔았더니'], end: lines(t, today), action: <Quick run={run} />, items: t.apps.map(a => { const e = endedOf(a.id); return { id: a.id, n: APPS[a.id].n, href: `/app/${a.id}`, tag: e && tag(e, today) }; }) };
}
// 고른 앱이 고리를 돌고, 끝난 앱만 떨어진다. 고르기 전에는 많이 쓰는 앱을 보여 준다
const GHOST = ['youtube', 'melon', 'netflix', 'karrot', 'spotify', 'coupangplay', 'bunjang', 'millie', 'tving', 'ytmusic', 'genie', 'joongna'];
function myView(ids: string[], news: number, today: string): View {
  const L = (ids.length ? ids : GHOST).map(appOf).filter((a): a is MyApp => !!a), dead = L.filter(a => a.dead), over = dead.filter(a => isOver(a.dead!, today)).length, n = L.length, all = L.every(a => !a.id.startsWith('x:')), show = [...dead.slice(0, 3), ...L.filter(a => !a.dead)].slice(0, 22).sort((a, b) => L.indexOf(a) - L.indexOf(b));
  return { c: MY, items: show.map(a => ({ id: a.id, n: a.n, href: a.href, img: a.img, tag: a.dead && tag(a.dead, today) })), action: <a className="go" href="#pick">{ids.length ? '내 앱 고치기' : '쓰는 앱 고르기'}</a>,
    ask: ids.length ? (news ? `지난번 뒤로 앱 ${news}개가 끝났어요` : '이 브라우저에 담아 둔 앱이에요') : '고르기만 하면 바로 알려 줘요', head: ids.length ? ['내가 쓰는 앱', `${n}개 중에서`] : ['내 휴대폰에도', '끝난 앱이'],
    end: !ids.length ? ['있는지', '볼까요?'] : dead.length ? over && over < dead.length ? [`${dead.length}개는 끝났거나`, '끝나는 앱'] : [`${dead.length}개는`, over ? '끝난 앱' : '곧 끝나는 앱'] : all ? ['끝난 앱은', '하나도 없어요'] : ['끝난 앱은', '찾지 못했어요'] };
}
function MyCaption({ ids, today }: { ids: string[]; today: string }) {
  const e = ids.map(appOf).filter(a => a?.dead).map(a => a!.dead!).sort((a, b) => b.d.localeCompare(a.d))[0];
  return <div className="cap"><p>{e ? <><span className="who">{eun(e.n)}</span><q>{dayOf(e)}에 {isOver(e, today) ? (e.kind === '파산' ? '파산했어요' : `${e.kind}됐어요`) : '끝나요'}</q><a href={e.url} target="_blank" rel="noreferrer">{e.by}에서 확인하기</a></> : <q>{ids.length ? '다시 오면 그사이 끝난 앱부터 보여 줄게요' : '끝난 앱을 고르면 이 무대에서 떨어져요'}</q>}</p></div>;
}
export type My = { ids: string[]; news: number; rev: number };
type Entry = { k: string; id: number; rev: number; first: boolean };
export const Stage = memo(function Stage({ topics, k, pick, today, open, still, my, run }: { topics: Topic[]; k: string; pick: (k: string) => void; today: string; open: Open; still: boolean; my: My; run: Run }) {
  const [list, setList] = useState<Entry[]>([{ k, id: 0, rev: 0, first: true }]), [box, away] = useAway<HTMLElement>(), now = topics.find(t => t.k === k), talk = now ? deadIn(now).filter(a => endedOf(a.id)!.quote[now.k]).map(a => a.id as string) : [];
  const [cap, setCap] = useState<{ k: string; i: number; on: boolean; hands?: boolean }>({ k, i: 0, on: false }), at = cap.k === k ? cap : { k, i: 0, on: false, hands: false }, lit = talk[at.i % Math.max(1, talk.length)], rev = k === 'my' ? my.rev : 0, born = useRef(0);
  useEffect(() => { born.current ||= Date.now(); }, []);
  // 주제를 바꾸면 새 종이가 내려온다. 처음 열자마자 바뀐 것이면(담아 둔 내 앱) 종이를 갈지 않고 바로 그 무대로 시작한다
  useEffect(() => { setList(L => { const o = L.at(-1)!; if (o.k === k && o.rev === rev) return L; const fresh = Date.now() - born.current < 400, e = { k, rev, id: o.id + 1, first: fresh }; return fresh ? [e] : [o, e]; }); }, [k, rev]);
  useEffect(() => { if (list.length < 2) return; const id = setTimeout(() => setList(L => L.slice(-1)), calmNow() ? 0 : 1300); return () => clearTimeout(id); }, [list]);
  // 자막은 끝난 앱을 한 바퀴만 돌고 멈춘다. 떨어진 앱을 가리키면 그 앱의 자막이 뜬다
  useEffect(() => { if (!at.on || at.hands || at.i >= talk.length || talk.length < 2 || still || away || calmNow()) return; const id = setTimeout(() => setCap({ k, i: at.i + 1, on: true }), 5200); return () => clearTimeout(id); }, [k, at.on, at.i, at.hands, talk.length, still, away]);
  const land = useRef(0); useEffect(() => () => clearTimeout(land.current), [k]);
  return <section ref={box} className="top-screen"><div className="stage">
    <nav className="tabs" aria-label="주제">{[...topics.map(t => [t.k, t.t]), ['my', '내 앱']].map(([key, t]) => <a key={key} href={`/${key}`} aria-current={key === k ? 'page' : undefined} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pick(key); }}>{t}</a>)}</nav>
    {list.map(({ k: key, id, first }, i) => { const t = topics.find(t => t.k === key), live = i === list.length - 1, v = t ? topicView(t, today, run) : myView(my.ids, my.news, today); return <Fragment key={id}>{!first && live && <i className="edge" style={{ '--c': v.c } as CSSProperties} />}<Scene v={v} first={first} old={!live} open={open} still={still || away || !live} lit={live && at.on ? lit : undefined}
      onLand={() => { if (!live) return; clearTimeout(land.current); land.current = window.setTimeout(() => setCap(c => (c.k === key && c.on ? c : { k: key, i: 0, on: true })), 420); }} onTouch={x => { const n = talk.indexOf(x); if (live && n >= 0) setCap({ k: key, i: n, on: true, hands: true }); }} /></Fragment>; })}
  </div>{now ? <Caption t={now} id={lit} on={at.on} pick={pick} /> : <MyCaption ids={my.ids} today={today} />}</section>;
});
