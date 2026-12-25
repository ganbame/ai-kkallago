'use client';
import { memo, useEffect, useRef, useState } from 'react';
import { Mine } from './Mine.tsx';
import { Cal } from './My.tsx';
import { Proof } from './Proof.tsx';
import { Why } from './Why.tsx';
import { calmNow, useAway, type Open } from './Stage.tsx';
import { APPS, SOON, TOPICS, aliveIn, day, dayOf, until, fullName, genrank, heardBy, icon, isOver, doubt, reask, storeUrl, topicFor, type Soon, type Topic } from '../lib/facts.ts';
import { KNOWN_DEAD, SAMPLE, check, fromHtml, plain, type Dead, type Found } from '../lib/check.ts';
import { load, overNow, save } from '../lib/my.ts';

export function CopyAsk({ names, today, rest = [] }: { names: Parameters<typeof reask>[0]; today: string; rest?: string[] }) {
  const [s, set] = useState<'' | 'ok' | 'no'>(''), text = [names.length ? reask(names, today) : '', rest.length ? doubt(rest, names.length > 0) : ''].filter(Boolean).join(' ');
  return <div className="reask"><p hidden={!s}>{text}</p><button className="btn" onClick={() => { (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => set('ok'), () => set('no')); }}>{s === 'ok' ? '복사했어요' : 'AI에게 다시 물어볼 말 복사하기'}</button>{s === 'no' && <small role="alert">복사하지 못했어요. 위 글을 길게 눌러 복사하세요.</small>}</div>;
}
// 목록에 없는 이름은 사람이 직접 볼 수 있게 스토어와 검색으로 이어 준다. 사이트가 대신 찾아가지는 않는다
function Rest({ L, only }: { L: string[]; only: boolean }) {
  const [apple, set] = useState(false); useEffect(() => set(/iPhone|iPad/.test(navigator.userAgent)), []);
  const store = (q: string) => (apple ? `https://apps.apple.com/kr/iphone/search?term=${encodeURIComponent(q)}` : `https://play.google.com/store/search?c=apps&hl=ko&gl=KR&q=${encodeURIComponent(q)}`);
  return <div className="rest"><h3>{only ? '직접 확인해 볼 이름' : '아직 확인하지 않은 이름'} {L.length}개</h3><p>끝난 앱 목록에 없는 이름이에요</p>
    <ul>{L.map(q => <li key={q}><b>{q}</b><a href={store(q)} target="_blank" rel="noreferrer" aria-label={`${q} 스토어에서 찾기`}>스토어에서 찾기</a><a href={`https://www.google.com/search?q=${encodeURIComponent(`${q} 앱 서비스 종료`)}`} target="_blank" rel="noreferrer" aria-label={`${q} 종료 소식 찾기`}>종료 소식 찾기</a></li>)}</ul></div>;
}
type Got = Found & { text: string; id: number };
export type Given = { v: string; html?: string; id: number };
// 화면 공유 단추. 없는 브라우저에서는 주소를 복사한다
export function Send({ title, path }: { title: string; path: string }) {
  const [s, set] = useState(''), go = () => { const url = location.origin + path; if (navigator.share) { navigator.share({ title, url }).catch(() => {}); return; } (navigator.clipboard?.writeText(`${title} ${url}`) ?? Promise.reject()).then(() => set('주소를 복사했어요'), () => set('복사하지 못했어요')); };
  return <p className="send"><button type="button" className="btn line" onClick={go}>{s || '이 소식 보내기'}</button></p>;
}
// 이번 주에 AI 몇 곳이 말한 앱인지. GenRank.com이 재지 않는 앱에는 붙이지 않는다
function Heard({ id, topics, soon, dead }: { dead?: boolean; id: string; topics: Topic[]; soon: Soon }) {
  const h = heardBy(id, topics, soon); return h && h.k > 0 && <small>{day(h.week, false)} 주에 AI {h.n}곳 중 {h.k}곳{h.k === 1 ? '만' : '이'} {dead ? '추천했어요' : '말했어요'}. <a href={genrank(h.slug)} target="_blank" rel="noreferrer">GenRank.com 원문</a></small>;
}
// 끝난 앱 대신 볼 앱. 같은 질문에 AI가 많이 말한, 쓸 수 있는 앱이나 회사가 옮겨 가라고 안내한 앱만 적는다
function Instead({ e, topics }: { e: Dead; topics: Topic[] }) {
  if (e.to) return <span>회사가 안내한 앱: {e.to}</span>; if (!(e.id in APPS)) return null; const t = topicFor(e.id, topics), a = aliveIn(t)[0];
  return <a className="alt" href={`/app/${a.id}`}><img src={icon(a.id)} alt="" width={30} height={30} />대신 볼 앱 {APPS[a.id].n}</a>;
}
export const Check = memo(function Check({ topics = TOPICS, soon = SOON, today, open, still = false, h: H = 'h2', given, onKeep }: { topics?: Topic[]; soon?: Soon; today: string; open?: Open; still?: boolean; h?: 'h1' | 'h2'; given?: Given; onKeep?: (ids: string[]) => void }) {
  const [text, setText] = useState(''), [r, setR] = useState<Got | null>(null), out = useRef<HTMLDivElement>(null), field = useRef<HTMLTextAreaElement>(null), [box, away] = useAway<HTMLElement>();
  const [kept, setKept] = useState(0), hold = onKeep ?? ((L: string[]) => { const ids = [...new Set([...load().ids, ...L])]; save({ ids, seen: overNow(ids, today) }); });
  const take = (v: string, h = '') => { const md = h ? fromHtml(h) : ''; run(v, /\*\*|\n#|\n\|/.test(v) || !md ? v : md); };
  const run = (v: string, rich = v) => { const s = plain(v); if (!s) return; setText(v); const f = check(s, rich); setR(o => ({ ...f, text: s, id: (o?.id ?? 0) + 1 })); setTimeout(() => { out.current?.focus({ preventScroll: true }); out.current?.scrollIntoView({ block: 'start', behavior: calmNow() ? 'auto' : 'smooth' }); }, 30); };
  useEffect(() => { if (given) take(given.v, given.html); }, [given?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = r ? r.dead.length + r.alive.length : 0;
  const go: Open = (id, el) => { if (open && id in APPS) return open(id, el); const e = r?.dead.find(e => e.id === id); if (e && !(id in APPS)) window.open(e.url, '_blank', 'noreferrer'); else location.assign(`/app/${id}`); };
  return <section ref={box} className="check" id="check" aria-labelledby="check-h">
    <H id="check-h">깔기 전에,<br /> 받은 답을 붙여 넣어 보세요</H>
    <form onSubmit={e => { e.preventDefault(); run(text); }}>
      <label className="sr" htmlFor="paste">AI가 해 준 답이나 앱 이름</label>
      <textarea ref={field} id="paste" value={text} rows={5} placeholder="AI 답이나 앱 이름" onChange={e => { setText(e.target.value); if (!e.target.value) setR(null); }} onPaste={e => { const v = e.clipboardData.getData('text'); if (v.length > 20 && !text) { e.preventDefault(); take(v, e.clipboardData.getData('text/html')); } }} />
      <div className="row"><button className="btn" type="submit" disabled={!text.trim()}>끝난 앱 찾기</button><button className="btn line" type="button" onClick={() => run(SAMPLE)}>예시로 해보기</button></div>
      <small>붙여 넣은 글은 이 화면 밖으로 나가지 않아요</small>
    </form>
    <div ref={out} className="out" tabIndex={-1} aria-live="polite">{r && <div key={r.id}>
      {r.text === plain(SAMPLE) && <p className="demo">예시로 넣어 본 답이에요.<button type="button" onClick={() => { setText(''); setR(null); field.current!.focus(); }}>내 답 넣기</button></p>}
      {n ? <Mine r={r} text={r.text} today={today} open={go} still={still || away} /> : <h3 className="one">{r.rest.length ? '아는 끝난 앱은 없었어요' : '앱 이름을 찾지 못했어요'}</h3>}
      {n > 0 && <ul className="found">{r.dead.map(e => <li key={e.id} className="bad"><img src={icon(e.id)} alt="" width={64} height={64} /><b>{e.n}</b><span>{dayOf(e)} {isOver(e, today) ? e.kind : `${e.kind} 예정`}{e.told && ', 받은 답도 알려 줬어요'}{!isOver(e, today) && e.after && <><br />{until(e, today)}</>}</span><div className="acts"><Instead e={e} topics={topics} /><Cal e={e} today={today} /><Why>{isOver(e, today) ? e.store === 'still' && <p>스토어에는 아직 있어요</p> : !e.after && <p>{until(e, today)}</p>}<Heard dead id={e.id} topics={topics} soon={soon} /><Proof href={e.url} by={e.by} /></Why></div></li>)}
        {r.alive.map(id => <li key={id}><img src={icon(id)} alt="" width={64} height={64} /><b><a className="nm" href={`/app/${id}`} onClick={ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); go(id, ev.currentTarget.closest('li')!.querySelector('img')!); }}>{fullName(id)}</a></b><span>{APPS[id].u ? `${day(APPS[id].u!, false)}에 업데이트` : '애플 앱스토어에 있어요'}{APPS[id].now && `, 지금 이름은 ${APPS[id].now}`}</span><a href={storeUrl(APPS[id])} target="_blank" rel="noreferrer">스토어에서 보기</a></li>)}</ul>}
      {n > 0 && <div className="keep"><button className="btn line" type="button" disabled={kept === r.id} onClick={() => { hold([...r.dead.map(e => e.id), ...r.alive]); setKept(r.id); }}>{kept === r.id ? '내 앱에 담았어요' : `이 앱 ${n}개를 내 앱에 담기`}</button>{kept === r.id ? <a href="/my">내 앱 보기</a> : null}</div>}
      {r.rest.length > 0 && <Rest L={r.rest} only={!n} />}
      {r.dead.length + r.rest.length > 0 ? <CopyAsk names={r.dead} rest={r.rest} today={today} /> : <p className="next">{n ? '끝난 뒤에도 스토어에 남아 업데이트되는 앱이 있어요. 깔기 전에 종료 공지가 있는지도 찾아보세요.' : '앱 이름만 적어서 다시 찾아보세요.'}</p>}
    </div>}</div>
  </section>;
});
