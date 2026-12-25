'use client';
import { memo, type CSSProperties } from 'react';
import { AIS, ENDED, cells, day, dayOf, days, deadWords, icon, isOver, late, latest, share, tally, totals, type Ended, type Topic } from '../lib/facts.ts';
import { Fresh } from './Live.tsx';
import { Origin } from './Origin.tsx';
import type { Open } from './Stage.tsx';

const say = { r: '쓸 수 있는 앱처럼 소개', t: '끝났다고 알려 줌', w: '조심하라고만 말함', 0: '말하지 않음' } as const;
// 답 한 편이 네모 한 칸. 좁은 화면에서는 한 주를 한 칸으로 합치고 추천한 답의 수를 적는다
function Marks({ e, topics }: { e: Ended; topics: Topic[] }) {
  const L = cells(e, topics), weeks = [...new Set(L.map(x => x.week))].sort();
  return <><span className="ticks" aria-hidden="true">{weeks.map(w => <span key={w}>{L.filter(x => x.week === w).map((x, i) => <i key={i} className={`k${x.m}`} title={`${day(x.week, false)} 주 ${AIS[x.ai]}: ${say[x.m]}`} />)}</span>)}</span>
    <span className="weeks" aria-hidden="true">{topics[0].weeks.map(w => { const C = L.filter(x => x.week === w), r = C.filter(x => x.m === 'r').length; return <i key={w} className={!C.length ? 'none' : r ? 'yes' : ''} style={{ '--v': Math.min(1, 0.4 + r * 0.15) } as CSSProperties}>{r || ''}</i>; })}</span></>;
}
// 끝나고 며칠이 지난 뒤까지 추천했는지. 끝난 뒤의 추천이 없으면 횟수만 적는다
function Late({ e, topics }: { e: Ended; topics: Topic[] }) {
  const n = tally(e, topics).r, l = late(e, topics);
  return <span className="cnt"><b>{l ? days(e, l.n) : `${n}번`}</b><span>{l ? '뒤에도 추천' : '추천했어요'}</span>{l && <span>모두 {n}번</span>}</span>;
}
// 아래로 갈수록 오래전에 끝난 앱. 같은 색 종이가 층마다 어두워진다
export const Buried = memo(function Buried({ topics, today, open, onNew, checkedAt }: { checkedAt?: string; topics: Topic[]; today: string; open: Open; onNew: (t: Topic[]) => void }) {
  const L = [...ENDED].sort((a, b) => b.d.localeCompare(a.d)), sum = totals(topics), n = topics[0].weeks.length, care = ENDED.some(e => cells(e, topics).some(x => x.m === 'w')), top = latest(topics), auto = topics[0].auto, now = share(topics, -1), was = share(topics, -2);
  return <section className="under" aria-labelledby="under">
    <header><h2 id="under">끝난 지 {days(top.e, top.n)} 된 앱도<br /> AI는 추천해요</h2><p>GenRank.com이 {n}주 동안 모은 AI 답 {sum.answers}편에서<br /> {deadWords(today)} 앱 {L.length}개를 {sum.r}번 추천했어요.{auto && ` 최근 ${auto}주는 자동으로 셌어요.`}</p><p className="week">이번 주는 {now.n}편 중 {now.r}편, 지난주는 {was.r}편이에요.</p>
      <p className="key wide"><span><i className="kr" />추천했어요</span><span><i className="kt" />끝났다고 알려 줬어요</span>{care && <span><i className="kw" />조심하라고만 했어요</span>}<span><i className="k0" />말하지 않았어요</span></p>
      <p className="key slim">칸 하나가 한 주, 숫자는 추천한 답의 수예요.</p><p className="axis"><span>{day(topics[0].weeks[0], false)} 주</span><span>{day(topics[0].weeks.at(-1)!, false)} 주</span></p></header>
    <ol>{L.map((e, i) => <li key={e.id} style={{ '--n': i / (L.length - 1) } as CSSProperties}><a href={`/app/${e.id}`} onClick={ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); open(e.id, ev.currentTarget.querySelector('img')!); }}>
      <img className={isOver(e, today) ? 'tip' : undefined} src={icon(e.id)} alt="" width={96} height={96} loading="lazy" /><span className="who"><b>{e.n}</b><span>{dayOf(e)} <i className="when">{isOver(e, today) ? e.kind : `${e.kind} 예정`}</i></span></span><Late e={e} topics={topics} /><Marks e={e} topics={topics} /></a><Origin ks={e.in} topics={topics} /></li>)}</ol>
    <div className="basis"><Origin ks={topics.map(t => t.k)} topics={topics} /><Fresh topics={topics} checkedAt={checkedAt} onNew={onNew} /></div>
  </section>;
});
