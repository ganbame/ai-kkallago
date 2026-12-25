'use client';
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AIS, byAi, deadWords, eun, icon, naverOwn, SOURCES, type Ai, type Topic } from '../lib/facts.ts';
import { Origin } from './Origin.tsx';
import { Why } from './Why.tsx';
import { calmNow } from './Stage.tsx';

type Row = ReturnType<typeof byAi>[number];
function Pile({ x, j }: { x: Row; j: number }) { // 횟수는 처음부터 적어 두고 아이콘만 쌓는다
  return <li><span className="heap">{x.r.map((id, i) => <img key={i} src={icon(id)} alt="" width={44} height={44} style={{ '--i': i, '--j': j, '--r': `${((i * 37 + j * 53) % 17) - 8}deg` } as CSSProperties} />)}</span><b>{x.r.length}번</b><span className="ai">{AIS[x.ai]}</span></li>;
}
// 어느 AI가 끝난 앱을 많이 추천했나. 추천 한 번에 아이콘 하나씩 쌓인다. 짧게 잰 AI는 비교할 수 없어서 근거에만 적는다
export const Piles = memo(function Piles({ topics, today }: { topics: Topic[]; today: string }) {
  const L = byAi(topics), most = Math.max(...L.map(x => x.n)), full = L.filter(x => x.n > most * 0.7), few = L.filter(x => x.n <= most * 0.7), top = full[0], none = full.filter(x => !x.r.length), own = naverOwn(topics);
  const box = useRef<HTMLDivElement>(null), [go, setGo] = useState<0 | 1 | 2>(2);
  useEffect(() => { if (calmNow()) return; setGo(0); const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setGo(1); o.disconnect(); } }, { threshold: 0.3 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  return <section className="piles" aria-labelledby="piles"><h2 id="piles">{deadWords(today)} 앱을<br /> {eun(AIS[top.ai])} {top.r.length}번,<br /> {none.length === 1 ? `${AIS[none[0].ai]}는 0번 추천했어요` : '가장 많이 추천했어요'}</h2>
    <div ref={box} className={`rows g${go}`}><ol style={{ '--cols': full.length } as CSSProperties}>{full.map((x, j) => <Pile key={x.ai} x={x} j={j} />)}</ol></div>
    <div className="own"><div className="trio">{(['audioclip', 'vibe', 'serieson'] as const).map(id => <img key={id} src={icon(id)} alt="" width={96} height={96} loading="lazy" />)}</div><h3>네이버 AI는 {deadWords(today)}<br /> 네이버 앱도 {own.r}번 추천했어요</h3></div>
    <Why><p>AI마다 답 {most}편에서 {deadWords(today)} 앱을 추천한 횟수예요.{few.length > 0 && ` 처음 4주만 잰 ${few.map(x => `${eun(AIS[x.ai])} ${x.n}편에서 ${x.r.length}번`).join(', ')}이에요.`}</p>
      <p>네이버 앱은 오디오클립, 바이브, 시리즈온이에요. 끝난다고 알려 준 적은 {own.t ? `${own.t}번이에요` : '없어요'}.</p>
      <p className="why">파산한 발란을 추천한 {AIS[SOURCES.balaan.ai as Ai]}의 답 {SOURCES.balaan.answers}편 중 {SOURCES.balaan.with}편에는 같은 글이 출처로 붙어 있었어요. 오디오클립이 끝났다고 알려 준 {AIS[SOURCES.audioclip.ai as Ai]}의 답 {SOURCES.audioclip.answers}편에는 모두 네이버의 종료 공지가 붙어 있었어요. 출처 때문인지는 알 수 없어요.</p>
      <Origin ks={topics.map(t => t.k)} topics={topics} /></Why>
  </section>;
});
