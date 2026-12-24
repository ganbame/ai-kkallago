'use client';
import { Fragment, memo, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AIS, APPS, asked, castOf, clash, day, dayOf, deadIn, endedOf, eul, eun, genrank, i_, icon, isOver, since, tag, type Topic } from '../lib/facts.ts';
import { SAMPLE } from '../lib/check.ts';
import { MY, appOf, type MyApp } from '../lib/my.ts';
import { runPlay, type Step } from '../lib/play.ts';
import { runStage, type Pose } from '../lib/stage.ts';

export type Open = (id: string, from: HTMLElement) => void;
export type Item = { id: string; n: string; href: string; tag?: string; img?: string; cast?: boolean }; // tag가 있으면 끝난 앱, cast면 연극에 나오는 앱
type Line = [string, string]; // 휴대폰에서는 두 조각을 두 줄로 나눈다
export const Words = ({ text, on, from = 0, gap = 60 }: { text: string; on: boolean; from?: number; gap?: number }) => <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className={on ? 'w on' : 'w'} style={{ transitionDelay: on ? `${(from + i) * gap}ms` : '0ms' }}>{w}</span></Fragment>)}</>;
const Say = ({ line, on, gap }: { line: Line; on: boolean; gap: number }) => <><Words text={line[0]} on={on} gap={gap} />{' '}<br className="m" /><Words text={line[1]} on={on} from={line[0].split(' ').length} gap={gap} /></>;

export const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 떨어진 앱의 그림자, 아이콘, 바닥에 적히는 말
export function Props({ items }: { items: Item[] }) {
  const floor = items.filter(a => a.tag || a.cast);
  return <>{floor.map(a => <i key={a.id} className="shadow" data-shadow={a.id} />)}
    {items.map(a => <a key={a.id} className="app" data-app={a.id} {...(a.tag ? { 'data-dead': '' } : {})} href={a.href} draggable={false}><img src={a.img ?? icon(a.id)} alt="" width={132} height={132} draggable={false} /><span className="nm">{a.n}</span></a>)}
    {floor.map(a => <a key={a.id} className="tag" data-tag={a.id} href={a.href} draggable={false} tabIndex={-1}>{a.n}{a.tag && <b>{a.tag}</b>}</a>)}</>;
}

const tie = (s: string) => s.replaceAll(' ', '\u00a0'); // 줄이 바뀌어도 AI 이름이나 '299일 뒤'가 둘로 나뉘지 않게 묶는다
// 연극 한 장면: 누가 무엇을 추천했는지(who, say), 깔고 나서 드러나는 말(told)
type Act = { id: string; dead: boolean; who: string; say: string; told: string; more: string; week?: string }; // week: 그 말을 받은 주
const PUSH = ['깔래요', '이것도 깔래요', '마지막으로 깔래요'];
function actsOf(t: Topic): Act[] {
  const n = t.ais.at(-1)!.length;
  return castOf(t).map(({ id, ais }) => {
    const a = APPS[id], e = endedOf(id), q = e?.quote[t.k];
    // 쓸 수 있는 앱은 저장해 둔 인용이 없다. 말을 지어내지 않고 어느 AI들이 말했는지만 적는다
    if (!e || !q) return { id, dead: false, who: `AI ${n}곳 중 ${ais.length}곳이 ${eul(a.n)} 말했어요`, say: ais.map(x => tie(AIS[x])).join(', '), told: `${eun(a.n)} ${tie('쓸 수 있는')} 앱이에요`, more: a.u ? `${day(a.u, false)}에 업데이트됐어요` : '애플 앱스토어에 있어요' };
    const c = clash(e), also = c && c.week === q.week && c.topic === t.k && c.said.includes(q.ai); // 같은 주, 같은 질문에 끝났다고 알려 준 AI가 있으면 함께 적는다
    return { id, dead: true, who: `${i_(AIS[q.ai])} ${eul(e.n)} 추천했어요`, say: `“${q.text}”`, told: `${e.n}, ${since(e, q.week).replace(/(판매가|새|일반|약|\S+일) (?=\S)/g, '$1\u00a0')}에도 ${i_(tie(AIS[q.ai]))} 추천했어요`, more: `${e.how}${also ? `. ${tie('같은 주에')} ${eun(AIS[c.told])} 끝났다고 알려 줬어요` : ''}`, week: q.week };
  });
}
// 장면마다 벽에 적히는 말과, 앱이 서 있는 '깔래요' 선반. 글은 모두 서버가 그린 화면에 들어 있고 차례가 되면 보인다
function Play({ acts, act, step, press, skip }: { acts: Act[]; act: number; step: Step; press: () => void; skip: () => void }) {
  const told = step === 'told', open = told || step === 'fall';
  return <div className="play">
    <div className="acts">{acts.map((a, i) => <div key={a.id} className="act" aria-hidden={i !== act || undefined}>
      <div className={i === act && !told ? 'talk on' : 'talk'}><p className="who">{a.who}</p><p className="say"><Words text={a.say} on={i === act && !told} gap={i ? 45 : 0} /></p></div>
      <div className={`told${i === act && told ? ' on' : ''}${a.dead ? '' : ' fine'}`} inert={!(i === act && told)}><p className="big"><Words text={a.told} on={i === act && told} gap={70} /></p><p className="more">{a.more}</p></div>
    </div>)}</div>
    <div className="seat"><img src={icon(acts[0].id)} alt="" width={150} height={150} /></div>
    <button type="button" className={open ? 'shelf open' : 'shelf'} aria-label={`${APPS[acts[act].id as keyof typeof APPS].n} 깔기`} onClick={press}>{PUSH[act]}</button>
    {act > 0 && !open && <button type="button" className="all" onClick={skip}>한 번에 다 보기</button>}
    <p className="sr" role="status">{told ? acts[act].told : ''}</p>
  </div>;
}

type View = { c: string; ask: ReactNode; head: Line; end: Line; items: Item[]; action?: ReactNode; acts: Act[] };
type SceneProps = { v: View; first: boolean; old: boolean; still: boolean; skip: boolean; hands: boolean; open: Open; onEnd: () => void };
function Scene({ v, first, old, still, skip, hands, open, onEnd }: SceneProps) {
  const el = useRef<HTMLDivElement>(null), play = useRef<ReturnType<typeof runPlay>>(null), ring = useRef<ReturnType<typeof runStage>>(null), from = useRef<Record<string, Pose>>(undefined), ground = useRef(0), keys = useRef(false);
  const [act, setAct] = useState(0), [step, setStep] = useState<Step>(v.acts.length && !skip ? 'wait' : 'end'), playing = step !== 'end';
  const [on, setOn] = useState(first), [hit, setHit] = useState(false), [dark, setDark] = useState(false); // 처음 여는 화면의 제목은 코드를 기다리지 않고 바로 보인다
  const fn = useRef({ open, onEnd }); fn.current = { open, onEnd };
  // 앞부분은 연극, 끝나면 고리. 앱들이 있던 자리(from)를 넘겨받아 끊기지 않게 잇는다
  useLayoutEffect(() => {
    if (!playing) return; if (calmNow()) { fn.current.onEnd(); setStep('end'); return; } setOn(true); // 움직임 줄이기 설정이면 바로 결과 화면
    const p = play.current = runPlay(el.current!, { cast: v.acts.map(a => ({ id: a.id, dead: a.dead })), onDark: setDark, onOpen: (id, e) => fn.current.open(id, e), onStep: (a, s) => { if (s === 'end') { from.current = p.poses(); ground.current = p.floor(); keys.current = !!document.activeElement?.closest('.shelf, .all'); setOn(false); fn.current.onEnd(); } setAct(a); setStep(s); } });
    return () => { p.end(); play.current = null; };
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (playing) return; const calm = calmNow(), next = !!from.current, none = !el.current!.querySelector('[data-dead]'), land = () => setHit(true);
    if (keys.current) el.current!.querySelector('h1')!.focus({ preventScroll: true }); // 키보드로 깔던 사람은 사라진 단추 대신 완성된 제목에서 이어 간다
    const words = window.setTimeout(() => { setOn(true); if (calm || none) land(); }, next ? 260 : first ? 60 : 460);
    ring.current = runStage(el.current!, { calm, from: from.current, floor: ground.current, lie: v.acts.length > 0, wait: next ? 260 : first ? 200 : 620, delay: next ? 1700 : first ? 1650 : 1900, onOpen: (id, e) => fn.current.open(id, e), onDark: setDark, onHit: land });
    return () => { clearTimeout(words); ring.current?.end(); ring.current = null; };
  }, [playing, first]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { play.current?.pause(still); ring.current?.pause(still); }, [still, playing]);
  useEffect(() => { if (hands) play.current?.touch(); }, [hands]);
  return <div className={first ? 'sheet-in' : 'sheet-in roll'}><div ref={el} className={`scene${playing ? ` playing at-${step}` : ''}${dark ? ' dark' : ''}${hit ? ' lit' : ''}`} style={{ '--c': v.c } as CSSProperties} aria-hidden={old || undefined} inert={old || undefined}>
    <div className="paper" /><div className="pool" /><div className="dim" />
    <p className="ask">{v.ask}</p>
    <div className="title"><h1 tabIndex={-1}><Say line={v.head} on={on} gap={60} />{' '}<br /><span className="end"><Say line={v.end} on={hit} gap={40} /></span></h1>{v.action}</div>
    {playing && <Play acts={v.acts} act={act} step={step} press={() => play.current?.press()} skip={() => play.current?.skip()} />}
    <Props items={v.items} />
  </div></div>;
}
function lines(t: Topic, today: string): Line {
  const n = t.apps.length, dead = deadIn(t); if (!dead.length) return [`${n}개 모두`, '쓸 수 있는 앱'];
  return [`${n}개 중 ${dead.length}개는`, dead.some(a => isOver(endedOf(a.id)!, today)) ? '끝난 앱' : '곧 끝나는 앱'];
}
export function useAway<T extends HTMLElement>() {
  const box = useRef<T>(null), [away, set] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => set(!e.isIntersecting)); o.observe(box.current!); return () => o.disconnect(); }, []);
  return [box, away] as const;
}
// 첫 화면에서 바로 붙여 넣는 칸. 줄바꿈이 남아야 이름을 잘 고르므로 한 줄짜리 textarea를 쓴다
export type Run = (v: string, html?: string) => void;
function Quick({ run, done = false }: { run: Run; done?: boolean }) {
  const [v, set] = useState(''), id = useId(), el = useRef<HTMLTextAreaElement>(null), go = () => { run(v.trim() ? v : SAMPLE); set(''); }; // 붙여 넣을 답이 없으면 예시 답으로 보여 준다
  return <form className="quick" onSubmit={e => { e.preventDefault(); go(); }}><label className="sr" htmlFor={id}>AI에게 받은 답이나 앱 이름</label>
    <textarea ref={el} id={id} rows={1} value={v} placeholder=" " enterKeyHint="search" autoComplete="off" onChange={e => set(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go(); } }}
      onPaste={e => { const t = e.clipboardData.getData('text'); if (t.length > 20 && !v) { e.preventDefault(); run(t, e.clipboardData.getData('text/html')); } }} /><span className="hint" aria-hidden="true">{done ? '내가 받은 답도 붙여 넣기' : <><span>AI에게 받은 답</span><i>AI 답</i> 붙여 넣기</>}</span><button type="submit">확인</button></form>;
}
function topicView(t: Topic, today: string): View {
  const [a, q, b] = asked(t.q), acts = actsOf(t), n = deadIn(t), over = n.some(a => isOver(endedOf(a.id)!, today));
  return { c: t.c, ask: <><span className="lead-in">{a} </span><q>{q}</q><span className="lead-out">{b}</span>{n.length > 0 && <span className="cue"> AI가 말한 {t.apps.length}개 중 {n.length}개는 {over ? '이미 끝난' : '곧 끝나는'} 앱이에요</span>}</>, head: ['AI가 깔라는', '대로 깔았더니'], end: lines(t, today), acts, items: t.apps.map(a => { const e = endedOf(a.id); return { id: a.id, n: APPS[a.id].n, href: `/app/${a.id}`, tag: e && tag(e, today), cast: acts.some(x => x.id === a.id) }; }) };
}
// 무대 앞자리. 연극을 보는 동안에도, 끝난 뒤에도 받은 답을 바로 붙여 넣는다. 끝나면 대표 근거와 인용이 함께 남는다
function Front({ t, done, run, onUse, pick }: { t: Topic; done: boolean; run: Run; onUse: () => void; pick: (k: string) => void }) {
  const el = useRef<HTMLDivElement>(null), top = useRef(0), proof = actsOf(t).find(a => a.dead);
  // 근거가 붙어 띠가 커질 때 무대 바닥과 같은 빠르기로 올라온다(lib/stage.ts의 sink)
  useLayoutEffect(() => { const y = el.current!.offsetTop, d = top.current - y; top.current = y; if (done && d > 0 && !calmNow()) el.current!.animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: `translateY(${i === 6 ? 0 : d * Math.exp(-0.7 * i)}px)` })), 600); }, [done, t.k]);
  return <div ref={el} className={done ? 'cap front done' : 'cap front'} onFocus={onUse}>
    {done && proof ? <div className="proof"><p className="who">{proof.told}</p><q>{proof.say}</q></div> : <p className="what">AI가 추천한 앱이 이미 끝난 앱인지 찾아 줘요</p>}<Quick run={run} done={done} />
    <p className="from"><a href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com {day(proof?.week ?? t.weeks.at(-1)!, false)} 주 원문 보기</a>{done && <a href="/my" onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pick('my'); }}>쓰는 앱 담아 두기</a>}</p></div>;
}
// 고른 앱이 고리를 돌고, 끝난 앱만 떨어진다. 고르기 전에는 많이 쓰는 앱을 보여 준다
const GHOST = ['youtube', 'melon', 'netflix', 'karrot', 'spotify', 'coupangplay', 'bunjang', 'millie', 'tving', 'ytmusic', 'genie', 'joongna'];
function myView(ids: string[], news: number, today: string): View {
  const L = (ids.length ? ids : GHOST).map(appOf).filter((a): a is MyApp => !!a), dead = L.filter(a => a.dead), over = dead.filter(a => isOver(a.dead!, today)).length, n = L.length, all = L.every(a => !a.id.startsWith('x:')), show = [...dead.slice(0, 3), ...L.filter(a => !a.dead)].slice(0, 22).sort((a, b) => L.indexOf(a) - L.indexOf(b));
  return { c: MY, acts: [], items: show.map(a => ({ id: a.id, n: a.n, href: a.href, img: a.img, tag: a.dead && tag(a.dead, today) })), action: <a className="go" href="#pick">{ids.length ? '내 앱 고치기' : '쓰는 앱 고르기'}</a>,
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
  const [list, setList] = useState<Entry[]>([{ k, id: 0, rev: 0, first: true }]), [box, away] = useAway<HTMLElement>(), now = topics.find(t => t.k === k), rev = k === 'my' ? my.rev : 0, born = useRef(0);
  const [done, setDone] = useState<string[]>([]), [hands, setHands] = useState(false); // 끝까지 본 주제는 다시 와도 처음부터 되풀이하지 않는다. 입력 칸을 쓰기 시작하면 앱이 저절로 깔리지 않는다
  useEffect(() => { born.current ||= Date.now(); }, []);
  // 주제를 바꾸면 새 종이가 내려온다. 처음 열자마자 바뀐 것이면(담아 둔 내 앱) 종이를 갈지 않고 바로 그 무대로 시작한다
  useEffect(() => { setList(L => { const o = L.at(-1)!; if (o.k === k && o.rev === rev) return L; const fresh = Date.now() - born.current < 400, e = { k, rev, id: o.id + 1, first: fresh }; return fresh ? [e] : [o, e]; }); }, [k, rev]);
  useEffect(() => { if (list.length < 2) return; const id = setTimeout(() => setList(L => L.slice(-1)), calmNow() ? 0 : 1300); return () => clearTimeout(id); }, [list]);
  return <section ref={box} className={now ? `top-screen show${done.includes(k) ? ' over' : ''}` : 'top-screen'} style={now && { background: now.c }}><div className="stage">
    <nav className="tabs" aria-label="주제">{[...topics.map(t => [t.k, t.t]), ['my', '내 앱']].map(([key, t]) => <a key={key} href={`/${key}`} aria-current={key === k ? 'page' : undefined} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pick(key); }}>{t}</a>)}</nav>
    {list.map(({ k: key, id, first }, i) => { const t = topics.find(t => t.k === key), live = i === list.length - 1, v = t ? topicView(t, today) : myView(my.ids, my.news, today); return <Fragment key={id}>{!first && live && <i className="edge" style={{ '--c': v.c } as CSSProperties} />}<Scene v={v} first={first} old={!live} open={open} still={still || away || !live} skip={done.includes(key)} hands={hands} onEnd={() => setDone(L => [...L, key])} /></Fragment>; })}
  </div>{now ? <Front t={now} done={done.includes(k)} run={run} onUse={() => setHands(true)} pick={pick} /> : <MyCaption ids={my.ids} today={today} />}</section>;
});
