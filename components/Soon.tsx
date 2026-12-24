import { KNOWN_DEAD } from '../lib/check.ts';
import { dayOf, dday, eun, genrank, icon, isOver, day, type Soon as S } from '../lib/facts.ts';
import { Cal } from './My.tsx';
// 앞으로 끝나는 앱. AI가 지금도 추천하는 앱을 맨 앞에, 나머지는 가까운 날부터 놓고 끝나는 날을 캘린더에 넣게 해 준다
export function Soon({ soon, today }: { soon: S; today: string }) {
  const L = KNOWN_DEAD.filter(e => !isOver(e, today)).sort((a, b) => Number(b.id === soon.id) - Number(a.id === soon.id) || a.d.localeCompare(b.d)), top = L.find(e => e.id === soon.id), r = [...soon.seen].filter(m => m === 'r').length, t = [...soon.seen].filter(m => m === 't').length; if (!L.length) return null;
  return <section className="soon" aria-labelledby="soon"><h2 id="soon">{top && r > 1 ? <>AI {soon.ais.length}곳 중 {r}곳이 추천한 앱이<br /> {dayOf(top).replace(/ \d+일$/, '')}에 끝나요</> : '앞으로 끝나는 앱'}</h2>
    {top && r > 1 && <p className="lead">{eun(top.n)} {dayOf(top)}에 끝나요. ‘{soon.q}’라고 묻자 {r}곳이 추천했고, {t ? `${t}곳만 끝난다고 알려 줬어요.` : '끝난다고 알려 준 곳은 없었어요.'}<br /> <a href={genrank(soon.slug)} target="_blank" rel="noreferrer">GenRank.com에서 {day(soon.week, false)} 주 원문 보기</a></p>}
    <ul className="found">{L.map(e => <li key={e.id}><img src={icon(e.id)} alt="" width={64} height={64} loading="lazy" /><b>{e.n}</b><span>{dayOf(e)}에 끝나요. {dday(e.d, today) ? `오늘 깔면 ${dday(e.d, today)}일 쓸 수 있어요` : '오늘이 마지막 날이에요'}</span><div className="acts"><Cal e={e} today={today} /><a href={e.url} target="_blank" rel="noreferrer">{e.by}에서 확인하기</a></div></li>)}</ul>
  </section>;
}
