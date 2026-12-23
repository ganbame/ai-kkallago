import { Foot } from '../../components/Foot.tsx';
import { Top } from '../../components/Top.tsx';
import { ENDED, LAST, TOPICS, WEEKS, day, dayOf, genrank, totals } from '../../lib/facts.ts';
import { meta } from '../../lib/meta.ts';
export const metadata = meta('/about', '끝난 앱을 세는 방법과 만든 방법', 'GenRank.com이 잰 AI 답에서 끝난 앱을 어떻게 찾고 셌는지, 끝난 날짜는 어디서 확인했는지 적었어요.', '/og/home.jpg');
const sum = totals();
export default function Page() {
  return <div className="site"><Top /><main className="prose"><h1>세는 방법과<br /> 만든 방법</h1>
    <h2>어떤 답을 셌나요</h2><p><a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a>은 매주 여러 AI에게 같은 질문을 하고 답을 모아 둬요. 그중 앱을 추천해 달라는 질문 {TOPICS.length}개를 골라 {day(WEEKS[0])} 주부터 {WEEKS.length}주 동안의 답 {sum.answers}편을 셌어요.</p>
    <ul>{TOPICS.map(t => <li key={t.k}><a href={genrank(t.slug)} target="_blank" rel="noreferrer">{t.q}</a></li>)}</ul>
    <h2>무엇을 추천으로 셌나요</h2><p>끝난 앱을 지금도 쓸 수 있는 앱처럼 소개한 답만 추천으로 셌어요. 끝났다고 함께 알려 준 답은 따로 세고, 회생 절차처럼 위험만 말한 답은 어느 쪽에도 넣지 않았어요. 답 끝에 붙은 참고 자료 제목은 AI가 한 말이 아니라서 뺐어요.</p><p>첫 화면의 개수는 가장 최근 주의 답에 이름이 나온 앱을 모두 센 거예요. 와우커머스는 앱을 찾지 못해서 뺐어요.</p>
    <h2>끝난 날짜는 어디서 봤나요</h2><ul>{ENDED.map(e => <li key={e.id}>{e.n}, {dayOf(e)}. <a href={e.url} target="_blank" rel="noreferrer">{e.by}</a></li>)}</ul><p>바이브는 새 가입이 막힌 11월 27일, 솔드아웃은 일반 거래가 멈춘 12월 1일 뒤의 답만 셌어요. 스토어에 남아 있는지는 12월 23일에 하나씩 확인했어요.</p>
    <h2>이 숫자로 말할 수 없는 것</h2><p>질문 {TOPICS.length}개와 {WEEKS.length}주만 본 결과라서, 어느 AI가 전체적으로 더 낫다는 뜻은 아니에요. 구글 AI 모드와 코파일럿은 앞의 4주만 잰 값이 있어요. 지난 {WEEKS.length}주는 답을 하나씩 읽은 결과와 규칙으로 센 결과가 같은지 맞춰 봤고, 새로 나오는 주는 그 규칙이 자동으로 세요.</p>
    <h2>어떻게 만들었나요</h2><p>주제와 방향, 화면을 고르는 일은 만든 사람이 했고, 코드와 문구 초안, AI 답을 읽고 분류하는 일, 끝난 날짜를 찾는 일은 Claude가 맡았어요. 답은 GenRank.com API v2로 받고, 화면은 Next.js로 만들었어요. 글꼴은 원티드 산스예요.</p>
  </main><Foot week={LAST} slug={TOPICS[0].slug} /></div>;
}
