'use client';
import { useEffect, useRef, useState } from 'react';
import { APPS, eun, fullName, icon, isOver, tag } from '../lib/facts.ts';
import { pieces, type Found } from '../lib/check.ts';
import { runStage } from '../lib/stage.ts';
import { Props, Words, calmNow, type Open } from './Stage.tsx';

// 붙여 넣은 글을 크게 펼친다. 끝난 앱은 글에서 빠져 바닥으로 떨어지고, 빈칸이 남는다
export function Mine({ r, text, today, open, still }: { r: Found; text: string; today: string; open: Open; still: boolean }) {
  const el = useRef<HTMLDivElement>(null), ctl = useRef<ReturnType<typeof runStage>>(null), [on, setOn] = useState(false), [dark, setDark] = useState(false), [gone, setGone] = useState(false), fn = useRef(open); fn.current = open;
  const n = r.dead.length + r.alive.length, d = r.dead.length, over = r.dead.filter(e => isOver(e, today)).length, end = over === d ? '끝난 앱' : over ? '끝났거나 곧 끝나는 앱' : '곧 끝나는 앱', seen = new Set<string>();
  const all = r.rest.length ? '확인한 앱' : '앱';
  const title = d && r.rest.length ? `${end} ${d}개를 찾았어요` : n === 1 ? `${eun(d ? r.dead[0].n : fullName(r.alive[0]))} ${d ? end : '쓸 수 있는 앱'}` : d === n ? `${all} ${n}개 모두 ${end}` : d ? `${all} ${n}개 중 ${d}개는 ${end}` : `${all} ${n}개 모두 쓸 수 있는 앱`;
  useEffect(() => {
    const calm = calmNow(); if (!d) { setOn(true); return; } if (calm) { setOn(true); setGone(true); }
    ctl.current = runStage(el.current!, { calm, wait: 0, delay: 620, onOpen: (id, e) => fn.current(id, e), onDark: v => { setDark(v); if (v) setGone(true); }, onHit: () => setOn(true) });
    return () => ctl.current?.end();
  }, [d]);
  useEffect(() => { ctl.current?.pause(still); }, [still]);
  return <div ref={el} className={`mine${dark ? ' dark' : ''}${gone ? ' gone' : ''}${on ? ' lit' : ''}${d ? '' : ' fine'}`}>
    <div className="paper" /><div className="pool" /><div className="dim" />
    <h3><Words text={title} on={on} gap={40} /></h3>
    <div className="letter">{pieces(text, r.marks).map((L, i) => <p key={i} className={/\n/.test(L.at(-1)?.s ?? '') ? 'line' : undefined}>{L.map((p, j) => { if (!p.id) return p.s; const dead = r.dead.some(e => e.id === p.id), again = seen.has(p.id); seen.add(p.id); return dead ? <span key={j} className="gap">{!again && <i className="slot" data-slot={p.id} />}<span>{p.s}</span></span> : <a key={j} className="hit" href={`/app/${p.id}`} onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(p.id!, e.currentTarget.querySelector('img') ?? e.currentTarget); }}>{!again && <img src={icon(p.id)} alt="" width={40} height={40} />}{p.s}</a>; })}</p>)}</div>
    <Props items={r.dead.map(e => ({ id: e.id, n: e.n, href: e.id in APPS ? `/app/${e.id}` : e.url, tag: tag(e, today) }))} />
  </div>;
}
