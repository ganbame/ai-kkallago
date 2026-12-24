'use client';
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AIS, byAi, deadWords, i_, icon, naverOwn, SOURCES, type Ai, type Topic } from '../lib/facts.ts';
import { Origin } from './Origin.tsx';
import { calmNow } from './Stage.tsx';

type Row = ReturnType<typeof byAi>[number];
function Pile({ x, j }: { x: Row; j: number }) { // 횟수는 처음부터 적어 두고 아이콘만 쌓는다
  return <li><span className="heap">{x.r.map((id, i) => <img key={i} src={icon(id)} alt="" width={44} height={44} style={{ '--i': i, '--j': j, '--r': `${((i * 37 + j * 53) % 17) - 8}deg` } as CSSProperties} />)}</span><b>{x.r.length}번</b><span className="ai">{AIS[x.ai]}</span><span className="of">답 {x.n}편 중</span></li>;
}
// 어느 AI가 끝난 앱을 많이 추천했나. 추천 한 번에 아이콘 하나씩 쌓인다. 짧게 잰 AI는 따로 놓는다
export const Piles = memo(function Piles({ topics, today }: { topics: Topic[]; today: string }) {
  const L = byAi(topics), most = Math.max(...L.map(x => x.n)), full = L.filter(x => x.n > most * 0.7), few = L.filter(x => x.n <= most * 0.7), top = full[0], none = full.filter(x => !x.r.length), told = L.filter(x => x.t).sort((a, b) => b.t - a.t), own = naverOwn(topics);
  const box = useRef<HTMLDivElement>(null), [go, setGo] = useState<0 | 1 | 2>(2);
  useEffect(() => { if (calmNow()) return; setGo(0); const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setGo(1); o.disconnect(); } }, { threshold: 0.3 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  return <section className="piles" aria-labelledby="piles"><h2 id="piles">{AIS[top.ai]}은 {top.r.length}번,<br /> {none.length === 1 ? `${AIS[none[0].ai]}는 한 번도 없었어요` : '가장 많이 추천했어요'}</h2>
    <p>{deadWords(today)} 앱을 추천할 때마다 아이콘을 하나씩 쌓았어요.{told.length > 0 && <><br /> 끝났다고 알려 준 답은 {told.map((x, i) => `${i ? AIS[x.ai] : i_(AIS[x.ai])} ${x.t}번`).join(', ')}이에요.</>}</p>
    <Origin ks={topics.map(t => t.k)} topics={topics} />
    <div ref={box} className={`rows g${go}`}><ol style={{ '--cols': full.length } as CSSProperties}>{full.map((x, j) => <Pile key={x.ai} x={x} j={j} />)}</ol>
      {few.length > 0 && <div className="few"><p>처음 4주만 잰 AI</p><ol style={{ '--cols': few.length } as CSSProperties}>{few.map((x, j) => <Pile key={x.ai} x={x} j={j + full.length} />)}</ol></div>}</div>
    <div className="own"><div className="trio">{(['audioclip', 'vibe', 'serieson'] as const).map(id => <img key={id} src={icon(id)} alt="" width={96} height={96} loading="lazy" />)}</div><h3>네이버 AI는 네이버가 끝내기로 한 서비스를 {own.r}번 추천했어요</h3><p>끝난다고 알려 준 적은 {own.t ? `${own.t}번이에요` : '없어요'}. 오디오클립, 바이브, 시리즈온이에요.</p><Origin ks={['books', 'podcasts', 'music', 'movies']} topics={topics} /></div>
    <div className="own why"><h3>파산한 발란을 추천한 {AIS[SOURCES.balaan.ai as Ai]}의 답 {SOURCES.balaan.answers}편 중 {SOURCES.balaan.with}편에는 같은 글이 출처로 붙어 있었어요</h3><p>제목은 ‘{SOURCES.balaan.title}’였어요. 오디오클립이 끝났다고 알려 준 {AIS[SOURCES.audioclip.ai as Ai]}의 답 {SOURCES.audioclip.answers}편에는 모두 네이버의 종료 공지가 붙어 있었어요. 출처 때문인지는 알 수 없지만, AI에게 종료 공지부터 찾아 달라고 해 볼 만해요.</p><Origin ks={['luxury', 'books']} topics={topics} /></div>
  </section>;
});
