import { Fragment } from 'react';
import { genrank, type Topic } from '../lib/facts.ts';
// 숫자 옆에 붙이는 출처. 센 질문마다 GenRank.com의 원문으로 이어 준다
export function Origin({ ks, topics }: { ks: Topic['k'][]; topics: Topic[] }) {
  return <p className="origin">GenRank.com 원문: {ks.map((k, i) => { const t = topics.find(t => t.k === k)!; return <Fragment key={k}>{i > 0 && ' '}<span><a href={genrank(t.slug)} target="_blank" rel="noreferrer" title={t.q}>{t.n}</a>{i < ks.length - 1 && ','}</span></Fragment>; })}</p>;
}
