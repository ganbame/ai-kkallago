'use client';
import { useCallback, useEffect, useState } from 'react';
import { AIS, day, genrank, jong, topicOf, type AppId, type Topic } from '../lib/facts.ts';
import type { Said } from '../lib/genrank.ts';

export const LIVE = { off: false }; // 서버가 없는 한 파일짜리 미리 보기에서는 끈다
type State<T> = { s: 'wait' | 'slow' | 'bad' } | { s: 'ok'; d: T };
// 받는 중, 늦음, 실패를 구분한다. 4초가 지나면 늦다고 알리고, 12초가 지나면 그만두고 다시 받기 단추를 보여 준다
function useGet<T>(url: string, given?: T) { // given: 서버가 화면을 그릴 때 이미 받아 둔 답
  const [st, set] = useState<State<T>>(given ? { s: 'ok', d: given } : { s: 'wait' }), [n, again] = useState(0);
  useEffect(() => {
    if (given && !n) return; if (LIVE.off) { set({ s: 'bad' }); return; } const stop = new AbortController(), slow = setTimeout(() => set({ s: 'slow' }), 4000), end = setTimeout(() => stop.abort('late'), 12000); let gone = false; set({ s: 'wait' });
    fetch(url, { signal: stop.signal }).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { if (!gone) set(d.ok ? { s: 'ok', d } : { s: 'bad' }); }, () => { if (!gone) set({ s: 'bad' }); }).finally(() => { clearTimeout(slow); clearTimeout(end); });
    return () => { gone = true; stop.abort(); clearTimeout(slow); clearTimeout(end); };
  }, [url, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return [st, useCallback(() => again(x => x + 1), [])] as const;
}
const fromApi = (week: string, at: string) => `가장 새로운 ${day(week, false)} 주의 답은 ${at}에 GenRank.com에서 바로 받아 셌어요.`;
// 새로 잰 주가 있는지 화면에서 바로 확인한다. 있으면 숫자를 모두 새 답으로 바꾼다
export function Fresh({ topics, checkedAt, onNew }: { topics: Topic[]; checkedAt?: string; onNew: (t: Topic[]) => void }) {
  const [week] = useState(topics[0].weeks.at(-1)!), [st, retry] = useGet<{ week: string; checkedAt: string; topics?: Topic[] }>(`/api/week?have=${week}`), d = st.s === 'ok' ? st.d : null;
  useEffect(() => { if (d?.topics) onNew(d.topics); }, [d, onNew]);
  return <p className="fresh" role="status">{st.s === 'wait' ? (checkedAt ? fromApi(week, checkedAt) : 'GenRank.com에 새로 잰 답이 있는지 보고 있어요.') : st.s === 'slow' ? `GenRank.com의 응답이 늦어요. ${day(week, false)} 주까지 받아 둔 답을 먼저 보여 줄게요.` : d ? fromApi(d.week, d.checkedAt) : <>{!LIVE.off && '지금은 새 답을 받지 못했어요. '}{day(week, false).replace(' ', '\u00a0')} 주까지 받아 둔 답이에요.{!LIVE.off && <button onClick={retry}>다시 받기</button>}</>}</p>;
}
const how = { r: '추천', t: '끝났다고 알림', w: '조심하라고만 함', 0: '' } as const;
// 이번 주 AI들이 이 앱을 어떻게 말했는지. GenRank.com에서 받은 답을 그 자리에서 읽어 그린다
export function Now({ id, dead, given }: { id: AppId; dead: boolean; given?: Said[] }) {
  const [st, retry] = useGet<{ said: Said[] }>(`/api/said/${id}`, given && { said: given }), L = st.s === 'ok' ? st.d.said : [], any = L.some(x => x.rows.some(r => r.m !== '0'));
  return <section className="now" aria-live="polite"><h3>이번 주 AI가<br /> 이 앱을 두고 한 말</h3>
    {st.s === 'wait' && <p className="lead">GenRank.com에서 AI 답을 받고 있어요.</p>}{st.s === 'slow' && <p className="lead">GenRank.com의 응답이 늦어지고 있어요. 조금만 기다려 주세요.</p>}
    {st.s === 'bad' && <><p className="lead">{LIVE.off ? '미리 보기에서는 GenRank.com의 답을 바로 받지 않아요.' : '지금은 GenRank.com에서 답을 받지 못했어요.'} 받아 둔 기록은 {dead ? '아래 표에' : '위에'} 있어요.</p>{!LIVE.off && <div className="row"><button className="btn" onClick={retry}>다시 받기</button></div>}</>}
    {st.s === 'ok' && !any && <p className="lead">이번 주에는 이 앱을 말한 AI가 없어요.</p>}
    {any && L.map(x => { const t = topicOf(x.k)!, none = x.rows.filter(r => r.m === '0'); return x.rows.length > none.length && <div key={x.k}><p className="qn">‘{t.q}’</p><ul>{x.rows.filter(r => r.m !== '0').map(r => <li key={r.ai}><b>{AIS[r.ai]}</b>{dead && <i className={`m${r.m}`}>{how[r.m]}</i>}{r.text === '이름만 적었어요' ? <span>{r.text}</span> : <q>“{r.text}”</q>}</li>)}</ul>{none.length > 0 && <p className="none">{none.map(r => AIS[r.ai]).join(', ')}{jong(AIS[none.at(-1)!.ai]) ? '은' : '는'} 말하지 않았어요.</p>}<p className="src"><a href={genrank(t.slug)} target="_blank" rel="noreferrer">GenRank.com에서 {day(x.week, false)} 주 원문 보기</a></p></div>; })}
  </section>;
}
