'use client';
import { useEffect, useRef, useState } from 'react';
import { dayOf, isOver } from '../lib/facts.ts';
import { LIVE } from './Live.tsx';
import { FIRST, REST, appOf, calendar, idOf, type MyApp } from '../lib/my.ts';

// 서버가 있으면 진짜 파일 주소를 쓴다. 아이폰은 data: 주소를 열지 못할 때가 있다
// mark: 되풀이되는 목록에서는 글 대신 달력 그림만 보인다
export const Cal = ({ e, today, mark }: { e: NonNullable<MyApp['dead']>; today: string; mark?: boolean }) => !isOver(e, today) && <a className={mark ? 'cal pin' : 'cal'} aria-label={mark ? `${e.n} 끝나는 날 캘린더에 넣기` : undefined} href={LIVE.off ? `data:text/calendar;charset=utf-8,${encodeURIComponent(calendar(e))}` : `/api/cal/${e.id}`} download={`${e.n} 끝나는 날.ics`}>{mark ? <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 2.8v4M16 2.8v4M3.5 10h17M12 12.6v5M9.5 15.1h5" /></svg> : '캘린더에 넣기'}</a>;
// 쓰는 앱 고르기. 끝난 앱도 표시 없이 섞여 있고, 다 고르면 무대에서 떨어진다
export function Pick({ ids, today, onSave }: { ids: string[]; today: string; onSave: (ids: string[]) => void }) {
  const [L, setL] = useState(ids), [more, setMore] = useState(false), [name, setName] = useState(''), box = useRef<HTMLUListElement>(null), was = ids.join(); useEffect(() => setL(ids), [was]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (id: string) => setL(o => (o.includes(id) ? o.filter(x => x !== id) : [...o, id])), own = L.filter(id => id.startsWith('x:')), shown = [...own, ...FIRST, ...(more ? REST : REST.filter(id => L.includes(id)))], dead = ids.map(appOf).filter(a => a?.dead);
  const add = () => { const s = name.trim(); if (!s) return; const id = idOf(s); setL(o => (o.includes(id) ? o : [...o, id])); setName(''); };
  return <section className="pick" id="pick" aria-labelledby="pick-h">
    {dead.length > 0 && <ul className="found">{dead.map(a => <li key={a!.id} className="bad"><img src={a!.img} alt="" width={64} height={64} /><b>{a!.n}</b><span>{dayOf(a!.dead!)} {isOver(a!.dead!, today) ? a!.dead!.kind : `${a!.dead!.kind} 예정`}</span><div className="acts"><Cal e={a!.dead!} today={today} /><a href={a!.dead!.url} target="_blank" rel="noreferrer">{a!.dead!.by}에서 확인하기</a></div></li>)}</ul>}
    <h2 id="pick-h">휴대폰에 있는 앱을<br /> 골라 보세요</h2><p>이 브라우저에만 저장돼요</p>
    <ul ref={box} className="grid">{shown.map(id => { const a = appOf(id); return a && <li key={id}><button type="button" aria-pressed={L.includes(id)} onClick={() => flip(id)}><img src={a.img} alt="" width={96} height={96} loading="lazy" /><span>{a.n}</span></button></li>; })}</ul>
    {!more && <button className="btn line" type="button" onClick={() => setMore(true)}>앱 더 보기</button>}
    <form onSubmit={e => { e.preventDefault(); add(); }}><label htmlFor="own">없는 앱은 이름을 적어 주세요</label><div><input id="own" value={name} maxLength={24} autoComplete="off" enterKeyHint="done" onChange={e => setName(e.target.value)} /><button className="btn" type="submit" disabled={!name.trim()}>담기</button></div></form>
    {(L.length > 0 || ids.length > 0) && <div className="bar"><span aria-live="polite">{L.length}개<i> 골랐어요</i></span>{L.length > 0 && <button type="button" className="none" onClick={() => setL([])}>비우기</button>}<button className="btn" type="button" onClick={() => onSave(L)}>{L.length ? '끝난 앱 보기' : '저장하기'}</button></div>}
  </section>;
}
