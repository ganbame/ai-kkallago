import { Foot } from './Foot.tsx';
import { Top } from './Top.tsx';
import apps from '../data/app-names.json' with { type: 'json' };
import { KNOWN_DEAD } from '../lib/check.ts';
import { TOPICS, SOON, day, dayOf, genrank, totals, type Topic } from '../lib/facts.ts';
export function About({ topics, checkedAt }: { topics: Topic[]; checkedAt?: string }) {
  const sum = totals(topics), weeks = topics[0].weeks;
  return <div className="site"><Top /><main className="prose"><h1>세는 방법과<br /> 만든 방법</h1>
    <h2>어떤 답을 셌나요</h2><p><a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a>은 매주 여러 AI에게 같은 질문을 하고 답을 모아 둬요. 그중 앱을 추천해 달라는 질문 {TOPICS.length}개를 골라 {day(weeks[0])} 주부터 {weeks.length}주 동안의 답 {sum.answers}편을 셌어요.</p>
    <ul>{TOPICS.map(t => <li key={t.k}><a href={genrank(t.slug)} target="_blank" rel="noreferrer">{t.q}</a></li>)}</ul>
    <h2>무엇을 추천으로 셌나요</h2><p>끝난 앱을 지금도 쓸 수 있는 앱처럼 소개한 답만 추천으로 셌어요. 끝났다고 함께 알려 준 답은 따로 세고, 회생 절차처럼 위험만 말한 답은 어느 쪽에도 넣지 않았어요. 답 끝에 붙은 참고 자료 제목은 AI가 한 말이 아니라서 뺐어요.</p><p>첫 화면의 개수와 ‘AI 몇 곳이 말했어요’는 추천인지와 상관없이, 가장 최근 주의 답에 이름이 나온 앱을 모두 센 거예요. 끝난 앱은 끝났다고 알려 준 답을 빼고 추천한 답만 셌어요. GenRank.com에서 받은 답으로 매주 다시 세요. 와우커머스는 앱을 찾지 못해서 뺐어요.</p><p>마이크로소프트 투두는 <a href={genrank(SOON.slug)} target="_blank" rel="noreferrer">{SOON.q}</a>라는 질문 하나에서 따로 세고, 위의 답 {sum.answers}편에는 넣지 않았어요.</p>
    <h2>며칠은 어떻게 셌나요</h2><p>앱이 끝난 날부터, AI가 그 앱을 마지막으로 추천한 주의 시작일까지 며칠인지 셌어요. 아직 끝나지 않은 바이브와 솔드아웃은 빼고 횟수만 적었어요. 구글 팟캐스트는 나라마다 끝난 날이 달라서 6월로 적고 며칠 앞에 ‘약’을 붙였어요.</p>
    <h2>끝난 날짜는 어디서 봤나요</h2><p>받은 답에서 찾아 주는, 끝났거나 곧 끝나는 앱은 {KNOWN_DEAD.length}개예요. 회사 공지나 기사에서 날짜를 확인한 앱만 넣었어요.</p><ul className="two">{[...KNOWN_DEAD].sort((a, b) => b.d.localeCompare(a.d)).map(e => <li key={e.id}>{e.n}, {dayOf(e)}. <a href={e.url} target="_blank" rel="noreferrer">{e.by}</a></li>)}</ul><p>바이브는 새 가입이 막힌 11월 27일, 솔드아웃은 일반 거래가 멈춘 12월 1일 뒤의 답만 셌어요. 추천받은 앱이 스토어에 남아 있는지는 12월 23일에 하나씩 확인했어요.</p>
    <h2>목록에 없는 이름은 어떻게 찾나요</h2><p>자주 쓰는 앱 이름 {apps.names.length}개를 미리 적어 두고, 거기 없는 이름은 제목, 굵은 글씨, 목록, 표처럼 앱 이름이 놓이는 자리를 보고 골라요. GenRank.com의 다른 질문 36개에 나온 AI 답 216편에 돌려 보니 211편에서 이름을 하나 넘게 찾았어요. 규칙으로 고른 말에는 앱이 아닌 말이 가끔 섞이고, 빠뜨리는 이름도 있어요. 그래서 끝났는지까지는 말하지 않고, 스토어와 검색으로 이어 주기만 해요.</p>
    <h2>이번 주 AI가 한 말은 어디서 오나요</h2><p>앱 이야기를 열면 GenRank.com API에서 가장 최근 주의 답을 받아, 그 앱을 말한 대목만 45자까지 옮겨요. 추천인지 아닌지는 규칙이 자동으로 가려요. 답 전체는 옆의 원문 링크에서 볼 수 있어요.</p>
    <h2>내 앱과 붙여 넣은 글은 어디에 있나요</h2><p>둘 다 지금 쓰는 브라우저 밖으로 나가지 않아요. 내 앱은 이 브라우저에만 저장돼서 다른 기기에서는 보이지 않고, 방문 기록을 지우면 함께 지워져요. 어느 AI가 추천할지 골라 둔 것도 똑같고, 캘린더에 넣을 때만 그 파일의 주소에 담겨요.</p>
    <h2>이 숫자로 말할 수 없는 것</h2><p>질문 {TOPICS.length}개와 {weeks.length}주만 본 결과라서, 어느 AI가 전체적으로 더 낫다는 뜻은 아니에요. 구글 AI 모드와 코파일럿은 앞의 4주만 잰 값이 있어요. 지난 {weeks.length}주는 답을 하나씩 읽은 결과와 규칙으로 센 결과가 같은지 맞춰 봤고, 새로 나오는 주는 그 규칙이 자동으로 세요.</p>
    <h2>어떻게 만들었나요</h2><p>주제와 방향, 화면을 고르는 일은 만든 사람이 했고, 코드와 문구 초안, AI 답을 읽고 분류하는 일, 끝난 날짜를 찾는 일은 Claude가 맡았어요. 답은 GenRank.com API v2로 받고, 화면은 Next.js로 만들었어요. 글꼴은 원티드 산스예요.</p>
    <h2>아이콘은 어디서 왔나요</h2><p>쓸 수 있는 앱의 아이콘과 업데이트 날짜는 각 앱의 구글 플레이나 애플 앱스토어 페이지에서 봤어요. 끝난 앱의 아이콘은 애플 앱스토어, windowsapp.co.kr, dashboard-icons에 남아 있는 것을 작게 썼고, 찾지 않은 앱은 이름을 글자로 적었어요. 어떤 앱인지 알아보게 하려고만 썼고, 권리는 각 회사에 있어요.</p>
  </main><Foot week={weeks.at(-1)!} checkedAt={checkedAt} /></div>;
}
