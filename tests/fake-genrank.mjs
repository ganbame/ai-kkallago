// 검사용 가짜 GenRank 서버. 질문마다 새 주(2026-12-27)의 짧은 답 세 편을 준다. 문장은 검사하려고 직접 썼다
import { createServer } from 'node:http';
const SAY = { 'ecommerce-shopping-best-general-4': ['머스트잇, 트렌비, 젠테, 크림, SSG닷컴을 보세요.', '발란과 머스트잇, 트렌비가 좋아요.', '발란은 파산했어요. 크림은 어때요.'], 'productivity-todo-best-general': ['투두이스트와 Microsoft To Do가 좋아요.', '마이크로소프트 투두를 추천해요.', 'Microsoft To Do는 2027년 6월에 종료돼요.'] };
createServer((q, r) => {
  const m = q.url.match(/^\/questions\/([\w-]+)\/results\?language=ko(?:&week=([\d-]+))?$/);
  if (!m || q.headers.authorization !== 'Bearer test') { r.statusCode = 401; return r.end('{}'); }
  const L = SAY[m[1]] ?? ['멜론과 지니, 스포티파이, 당근, 넷플릭스가 좋아요.', '왓챠와 티빙, 웨이브, 밀리의 서재, 윌라가 있어요.', '번개장터와 중고나라, 팟빵이 있어요.'];
  r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ week_start: m[2] ?? '2026-12-27', models: [], responses: ['anthropic/x', 'google/x', 'openai/x'].map((id, i) => ({ model_id: id, response_text: L[i] })) }));
}).listen(4391, '127.0.0.1');
