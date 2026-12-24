import { day, genrank } from '../lib/facts.ts';
// slug가 없으면 질문 하나가 아니라 GenRank.com 첫 화면으로 잇는다
export function Foot({ week, slug, checkedAt }: { week: string; slug?: string; checkedAt?: string }) {
  return <footer className="foot"><p><b>출처: <a href={slug ? genrank(slug) : 'https://www.genrank.com/ko-kr'} target="_blank" rel="noreferrer">GenRank.com</a></b><span>{day(week)}에 시작한 주까지 잰 답</span>{checkedAt && <span>새로 잰 주가 있는지 {checkedAt}에 확인했어요</span>}</p><p><a href="/about">세는 방법과 만든 방법</a></p><p className="tiny">아이콘의 권리는 각 회사에 있고, 이 사이트와 관계없어요</p></footer>;
}
