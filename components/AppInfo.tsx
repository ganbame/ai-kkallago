import { Fragment, type CSSProperties } from 'react';
import { AIS, APPS, CHECKED, clash, daysAfter, aliveIn, always, i_, jong, since, late, cells, day, dayOf, endedOf, eun, fullName, genrank, icon, isOver, storeUrl, tally, topicFor, what, type Ai, type AppId, type Topic } from '../lib/facts.ts';
import { CopyAsk, Send } from './Check.tsx';
import type { Said } from '../lib/genrank.ts';
import { Now } from './Live.tsx';
import { Origin } from './Origin.tsx';
import { Cal } from './My.tsx';

const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;
const say = { r: '추천했어요', t: '끝났다고 알려 줬어요', w: '조심하라고만 했어요', 0: '말하지 않았어요' } as const;
// 앱 한 개의 자세한 이야기. 첫 화면 위에 펼친 창과 /app/이름 페이지가 같이 쓴다
export function AppInfo({ id, topics, today, topic, said, h = 'h2' }: { id: AppId; topics: Topic[]; today: string; topic?: Topic['k']; said?: Said[]; h?: 'h1' | 'h2' }) {
  const a = APPS[id], e = endedOf(id), name = fullName(id), H = h, mine = topics.filter(t => t.apps.some(x => x.id === id)), t = topicFor(id, topics, topic);
  if (!e) {
    return <article className="info" style={{ '--c': t.c } as CSSProperties}>
      <img className="face" src={icon(id)} alt="" width={160} height={160} /><H>{eun(name)}<br /> 쓸 수 있는 앱이에요</H>
      <p className="lead">{a.u ? `구글 플레이에 있고, ${day(a.u, false)}에 업데이트됐어요.` : '애플 앱스토어에 있어요.'}{a.now && ` 지금 이름은 ${a.now}예요.`} {day(CHECKED, false)}에 확인했어요.</p>
      <div className="row"><a className="btn" href={storeUrl(a)} target="_blank" rel="noreferrer">스토어에서 보기</a></div>
      {mine.map(t => { const L = t.apps.find(x => x.id === id)!.ais; return <div className="said" key={t.k}><h3>‘{t.q}’에<br /> AI {t.ais.at(-1)!.length}곳 중 {L.length}곳이 말했어요</h3><p>{L.map(x => AIS[x]).join(', ')}</p><p className="src"><Ext href={genrank(t.slug)}>GenRank.com에서 {day(t.weeks.at(-1)!, false)} 주 원문 보기</Ext></p></div>; })}
      <Now id={id} dead={false} given={said} />
    </article>;
  }
  const over = isOver(e, today), n = tally(e, topics), L = cells(e, topics), alive = aliveIn(t).slice(0, 3), ever = always(e, topics), odd = clash(e, topics), after = a.u && over ? daysAfter(e, a.u) : 0;
  const last = late(e, topics); const quote = (k: Topic['k']) => { const q = e.quote[k], T = topics.find(x => x.k === k)!; return q && <blockquote><h3>{since(e, q.week)}에 {i_(AIS[q.ai])} 한 말</h3><p>“{q.text}”</p><footer><Ext href={genrank(T.slug)}>GenRank.com에서 {day(q.week, false)} 주 원문 보기</Ext></footer>{last && last.week !== q.week && <p className="src">가장 최근 추천은 {since(e, last.week)}예요</p>}</blockquote>; }, said1 = e.in.find(k => e.quote[k]);
  return <article className="info gone" style={{ '--c': t.c } as CSSProperties}>
    <img className="face" src={icon(id)} alt="" width={160} height={160} /><H>{eun(name)}<br /> {dayOf(e)}에<br /> {what(e, today)}</H>
    <p className="lead">{e.how}. <Ext href={e.url}>{e.by}에서 확인하기</Ext></p>{!over && <div className="row"><Cal e={{ ...e, as: a.as }} today={today} /></div>}
    <div className="more"><h3>AI가 많이 말한 앱 중<br /> 지금 쓸 수 있는 앱</h3><ul>{alive.map(x => <li key={x.id}><a href={`/app/${x.id}`}><img src={icon(x.id)} alt="" width={88} height={88} /><b>{APPS[x.id].n}</b></a></li>)}</ul></div>
    {said1 && quote(said1)}
    <Now id={id} dead given={said} />
    <div className="log">{ever ? <h3>{AIS[ever.ai]}{jong(AIS[ever.ai]) ? '은' : '는'}<br /> {ever.weeks}주 내내 추천했어요</h3> : <h3>답 {n.n}편 중<br /> {n.r}편이 추천했어요</h3>}<p className="lead">{ever && `답 ${n.n}편 중 ${n.r}편이 추천했고, `}{n.t ? `${n.t}편은 끝났다고 알려 줬어요.` : '끝났다고 알려 준 답은 없었어요.'}{odd && ` ${day(odd.week, false)} 주에는 ${i_(AIS[odd.told])} 끝났다고 알려 줬는데, 같은 질문에 ${i_(AIS[odd.said[0]])} 추천했어요.`}</p>
      {e.in.map(k => { const T = topics.find(x => x.k === k)!, C = L.filter(x => x.topic === k), W = T.weeks.filter(w => C.some(x => x.week === w)), ais = (Object.keys(AIS) as Ai[]).filter(x => C.some(c => c.ai === x)); const table = <table><caption>‘{T.q}’</caption><thead><tr><th scope="col"><span className="sr">AI</span></th>{W.map(w => <th key={w} scope="col">{Number(w.slice(5, 7))}.{Number(w.slice(8))}</th>)}</tr></thead><tbody>{ais.map(x => <tr key={x}><th scope="row">{AIS[x]}</th>{W.map(w => { const c = C.find(c => c.ai === x && c.week === w); return <td key={w}>{c ? <i className={`k${c.m}`} role="img" aria-label={say[c.m]} /> : <span className="sr">잰 값 없음</span>}</td>; })}</tr>)}</tbody></table>; return k === e.in[0] ? <Fragment key={k}>{table}</Fragment> : <details key={k}><summary>‘{T.q}’</summary>{k !== said1 && quote(k)}{table}</details>; })}<Origin ks={e.in} topics={topics} />
      <p className="key"><span><i className="kr" />추천</span><span><i className="kt" />끝났다고 알림</span>{L.some(x => x.m === 'w') && <span><i className="kw" />조심하라고만 함</span>}<span><i className="k0" />말 없음</span></p></div>
    <p className="lead">{e.store === 'still' ? `구글 플레이에는 아직 앱이 남아 있어서, 스토어만 봐서는 ${over ? '끝난' : '곧 끝나는'} 걸 알 수 없어요.${after > 30 ? ` 끝난 지 ${after}일 뒤인 ${day(a.u!)}에도 업데이트됐어요.` : ''}` : '구글 플레이에서도 사라졌어요.'} {day(CHECKED, false)}에 확인했어요.</p>
    <CopyAsk names={[e]} today={today} /><Send title={`${eun(name)} ${dayOf(e)}에 ${over ? '끝난' : '끝나는'} 앱이에요`} path={`/app/${id}`} />
  </article>;
}
