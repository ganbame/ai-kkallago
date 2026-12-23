'use client';
import { useRef, useState } from 'react';
import { Mine } from './Mine.tsx';
import { calmNow, useAway, type Open } from './Stage.tsx';
import { APPS, day, dayOf, fullName, icon, isOver, reask, storeUrl } from '../lib/facts.ts';
import { KNOWN_DEAD, SAMPLE, check, plain, type Found } from '../lib/check.ts';

export function CopyAsk({ names, today }: { names: Parameters<typeof reask>[0]; today: string }) {
  const [s, set] = useState<'' | 'ok' | 'no'>(''), text = reask(names, today);
  return <div className="reask"><p>{text}</p><button className="btn" onClick={() => { (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => set('ok'), () => set('no')); }}>{s === 'ok' ? '복사했어요' : 'AI에게 다시 물어볼 말 복사하기'}</button>{s === 'no' && <small role="alert">복사하지 못했어요. 위 글을 길게 눌러 복사하세요.</small>}</div>;
}
type Got = Found & { text: string; id: number };
export function Check({ today, open, still = false, h: H = 'h2' }: { today: string; open?: Open; still?: boolean; h?: 'h1' | 'h2' }) {
  const [text, setText] = useState(''), [r, setR] = useState<Got | null>(null), out = useRef<HTMLDivElement>(null), [box, away] = useAway<HTMLElement>();
  const run = (v: string) => { const s = plain(v); if (!s) return; setText(v); setR(o => ({ ...check(s), text: s, id: (o?.id ?? 0) + 1 })); setTimeout(() => { out.current?.focus({ preventScroll: true }); out.current?.scrollIntoView({ block: 'start', behavior: calmNow() ? 'auto' : 'smooth' }); }, 30); };
  const n = r ? r.dead.length + r.alive.length : 0, short = !!r && r.text.length < 24;
  const go: Open = (id, el) => { if (open && id in APPS) return open(id, el); const e = r?.dead.find(e => e.id === id); if (e && !(id in APPS)) window.open(e.url, '_blank', 'noreferrer'); else location.assign(`/app/${id}`); };
  return <section ref={box} className="check" id="check" aria-labelledby="check-h">
    <H id="check-h">깔기 전에,<br /> 받은 답을 붙여 넣어 보세요</H>
    <form onSubmit={e => { e.preventDefault(); run(text); }}>
      <label className="sr" htmlFor="paste">AI가 해 준 답이나 앱 이름</label>
      <textarea id="paste" value={text} rows={5} placeholder="AI 답을 통째로 붙여 넣거나, 앱 이름만 적어도 돼요" onChange={e => { setText(e.target.value); if (!e.target.value) setR(null); }} onPaste={e => { const v = e.clipboardData.getData('text'); if (v.length > 20 && !text) { e.preventDefault(); run(v); } }} />
      <div className="row"><button className="btn" type="submit" disabled={!text.trim()}>끝난 앱 찾기</button><button className="btn line" type="button" onClick={() => run(SAMPLE)}>예시로 해보기</button></div>
      <small>붙여 넣은 글은 이 화면 밖으로 나가지 않아요. 지금은 끝난 앱 {KNOWN_DEAD.length}개와 쓸 수 있는 앱 {Object.keys(APPS).length - KNOWN_DEAD.filter(e => e.id in APPS).length}개를 알아볼 수 있어요.</small>
    </form>
    <div ref={out} className="out" tabIndex={-1} aria-live="polite">{r && <div key={r.id}>
      {n ? <Mine r={r} text={r.text} today={today} open={go} still={still || away} /> : <h3 className="one">{short ? '아직 확인하지 않은 앱이에요' : '아는 앱 이름을 찾지 못했어요'}</h3>}
      {n > 0 && <ul className="found">{r.dead.map(e => <li key={e.id} className="bad"><img src={icon(e.id)} alt="" width={64} height={64} /><b>{e.n}</b><span>{dayOf(e)} {isOver(e, today) ? e.kind : `${e.kind} 예정`}{e.told && ', 받은 답도 알려 줬어요'}</span><a href={e.url} target="_blank" rel="noreferrer">{e.by}에서 확인하기</a></li>)}
        {r.alive.map(id => <li key={id}><img src={icon(id)} alt="" width={64} height={64} /><b>{fullName(id)}</b><span>{APPS[id].u ? `${day(APPS[id].u!, false)}에 업데이트` : '애플 앱스토어에 있어요'}{APPS[id].now && `, 지금 이름은 ${APPS[id].now}`}</span><a href={storeUrl(APPS[id])} target="_blank" rel="noreferrer">스토어에서 보기</a></li>)}</ul>}
      {r.dead.length > 0 ? <CopyAsk names={r.dead} today={today} /> : <div className="next"><p>{n ? '목록에 없는 앱도 있을 수 있어요. ' : ''}스토어의 마지막 업데이트 날짜와 종료 공지를 먼저 보세요. 끝났는데 스토어에 남아 있는 앱도 있어요.</p>{short && !n && <div className="row"><a className="btn" target="_blank" rel="noreferrer" href={`https://play.google.com/store/search?c=apps&hl=ko&gl=KR&q=${encodeURIComponent(r.text)}`}>구글 플레이에서 찾기</a><a className="btn line" target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(r.text + ' 서비스 종료')}`}>종료 소식 찾기</a></div>}</div>}
    </div>}</div>
  </section>;
}
