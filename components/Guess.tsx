'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AIS, day, eul, genrank, icon, type Ai, type Topic } from '../lib/facts.ts';
import { grade, load, nameOf, nextWeek, past, resultWeek, openDay, pack, roundOf, save, topicOfRound, unpack, type Store } from '../lib/guess.ts';
import { Send } from './Check.tsx';
import { LIVE } from './Live.tsx';
import { calmNow } from './Stage.tsx';
import './guess.css';

// 끝난 앱을 어느 AI가 추천할지 맞히기. 처음에는 이번 주로 바로 채점해 보고, 다음 주를 골라 두면 다시 왔을 때 채점한다
export function Guess({ topics, today, look, onNew }: { topics: Topic[]; today: string; look: boolean; onNew: (t: Topic[]) => void }) {
  const [st, set] = useState<Store>({ hit: 0, all: 0 }), [picks, setPicks] = useState(''), [first, setFirst] = useState<string | null>(null), [inView, setIn] = useState(false), [edit, setEdit] = useState(false), [fresh, setFresh] = useState(false), box = useRef<HTMLElement>(null), head = useRef<HTMLHeadingElement>(null);
  const last = topics[0].weeks.at(-1)!, keep = (s: Store) => { set(s); save(s); };
  useEffect(() => { const s = load(), back = s.now ? undefined : unpack(location.hash.split('#guess=')[1]); if (back) { s.now = back; s.tried = true; save(s); } set(s); setFresh(!!s.now && !s.now.seen); if (location.hash.startsWith('#guess=')) { history.replaceState(null, '', '#guess'); setTimeout(() => box.current?.scrollIntoView({ block: 'start', behavior: 'instant' }), 60); } }, []); // fresh: 채점을 아직 보지 못하고 다시 온 사람
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && setIn(true), { threshold: 0.3 }); o.observe(box.current!); return () => o.disconnect(); }, []);

  const now = st.now, was = now && resultWeek(now, topicOfRound(now.id, topics)); // was: 채점할 주. 아직 없으면 기다리는 중
  const step = first !== null ? 'first' : now && was ? 'done' : now && !edit ? 'wait' : st.tried ? 'pick' : 'try';
  const id = (step === 'done' || step === 'wait') ? now!.id : roundOf(nextWeek(last)).id, t = topicOfRound(id, topics), week = step === 'done' ? was! : step === 'try' || step === 'first' ? last : nextWeek(last);
  const ais = step === 'done' || step === 'wait' ? now!.ais : t.ais.at(-1)!, mine = step === 'done' || step === 'wait' ? now!.picks : first ?? picks, open = step === 'first' || step === 'done';
  const g = open ? grade(ais, mine, t, id, week) : null, { n, how } = nameOf(id, today), rec = g?.rows.filter(r => r.m === 'r').length, sum = { hit: st.hit + (g?.hit ?? 0), all: st.all + (g?.all ?? 0) };

  // 내 앱 화면에는 새 주를 확인하는 곳이 없어서, 기다리는 사람에게만 여기서 확인해 준다
  useEffect(() => { if (step !== 'wait' || !look || LIVE.off) return; const stop = new AbortController(); fetch(`/api/week?have=${last}`, { signal: stop.signal }).then(r => r.json()).then(d => { if (d.topics) onNew(d.topics); }).catch(() => {}); return () => stop.abort(); }, [step, look, last, onNew]);
  useEffect(() => { if (step === 'done' && inView && !now!.seen) keep({ ...st, now: { ...now!, seen: true } }); }, [step, inView]); // eslint-disable-line react-hooks/exhaustive-deps
  const turn = () => requestAnimationFrame(() => { head.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: 'start', behavior: calmNow() ? 'auto' : 'smooth' }); });
  const flip = (ai: Ai) => setPicks(p => (p.includes(ai) ? p.replace(ai, '') : p + ai));
  const done = () => { if (step === 'try') { setFirst(picks); keep({ ...st, tried: true }); } else { keep({ ...st, tried: true, now: { base: last, id, ais, picks } }); setEdit(false); } turn(); };
  const again = () => { setPicks(''); if (step === 'done') keep({ tried: true, ...sum }); setFirst(null); turn(); };

  return <section ref={box} className={`guess is-${step}${inView ? ' show' : ''}`} id="guess" aria-labelledby="guess-h" style={{ '--c': t.c } as CSSProperties}>
    <p className="gq">“{t.q}”</p>
    <h2 id="guess-h" ref={head} tabIndex={-1}>{step === 'try' ? <>{how} {n},<br /> 어느 AI가 추천했을까요?</> : step === 'pick' ? <>다음 주에는 누가<br /> {eul(n)} 추천할까요?</> : step === 'wait' ? <>{today <= openDay(week) ? `${day(openDay(week), false)}쯤` : '새 답이 나오면'}<br /> 채점해 줄게요</> : !g!.all ? <>{day(week, false)} 주에는<br /> 나온 답이 없어요</> : rec ? <>AI {g!.all}곳 중 {rec}곳이<br /> {eul(n)} 추천했어요</> : <>이번에는 아무도<br /> 추천하지 않았어요</>}</h2>
    <p className="gsub">{step === 'try' ? `${day(week, false)} 주 답 기준이에요. 여러 곳 골라도 돼요` : step === 'pick' ? '골라 두고 다시 오면 채점해요' : step === 'wait' ? `${day(week, false)} 주 답으로 채점해요` : <>{g!.all > 0 && <strong>{g!.all < ais.length && '답이 나온 '}{g!.all}곳 중 {g!.hit}곳 맞혔어요</strong>}{step === 'done' && st.all > 0 && ` 지금까지 ${sum.all}번 중 ${sum.hit}번`}<a href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com {day(week, false)} 주 원문 보기</a></>}</p>
    <ul className="slots">{([...ais] as Ai[]).map((ai, i) => { const r = g?.rows[i], on = mine.includes(ai), p = past(t, id, ai, week), hint = step === 'try' ? '' : `${p.n}주 중 ${p.r}번 추천`;
      const face = <><span className={`slot-in${on ? ' on' : ''}${r ? (r.m === 'r' ? ' yes' : r.m === undefined ? ' none' : ' no') : ''}`}><img src={icon(id)} alt="" width={128} height={128} /></span><b>{AIS[ai]}</b></>;
      return <li key={ai} style={{ '--i': i } as CSSProperties}>{open || step === 'wait' ? <div>{face}<span className={r ? 'gh' : 'sr'}>{!r ? (on ? '골랐어요' : '') : r.m === undefined ? '답 없음' : r.m === 'r' ? '추천했어요' : r.m === 't' ? '끝났다고 알림' : '추천 안 함'}</span>{r && r.ok !== null && <span className={r.ok ? 'mark ok' : 'mark'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={r.ok ? 'M4 12.5l5.4 5.4L20 6.6' : 'M6 6l12 12M18 6L6 18'} /></svg>{r.ok ? '맞힘' : '못 맞힘'}</span>}</div> : <button type="button" aria-pressed={on} onClick={() => flip(ai)}>{face}{hint && <span className="gh">{hint}</span>}</button>}</li>; })}</ul>
    <div className="row">{open ? <button type="button" className="btn" onClick={again}>다음 주도 맞히기</button> : step === 'wait' ? <><a className="btn" href={`/api/remind/${week}?g=${pack(now!)}`} download={`guess-${week}.ics`}>캘린더에 넣기</a><button type="button" className="btn line" onClick={() => { setPicks(now!.picks); setEdit(true); }}>고치기</button></> : <button type="button" className="btn" disabled={step === 'try' && !picks} onClick={done}>{step === 'try' ? '채점하기' : picks ? '골라 두기' : '아무도 안 할 것 같아요'}</button>}</div>
    {step === 'done' && g!.all > 0 && <Send title={`${eul(n)} 추천한 AI, ${g!.all}곳 중 ${g!.hit}곳을 맞혔어요`} path="/#guess" />}
    {step === 'done' && fresh && <button type="button" className="news" onClick={() => { keep({ ...st, now: { ...now!, seen: true } }); turn(); }}>{n} 채점 결과가 나왔어요</button>}
  </section>;
}
