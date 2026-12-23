# AI가 깔라는 대로 깔았더니

AI가 추천한 앱에 이미 끝난 앱이 섞여 있는지 보여 주고, 내가 받은 답도 확인해 주는 사이트예요.

- 누가 쓰나요: AI에게 앱을 추천받고 깔기 전인 사람
- 무엇을 알 수 있나요: AI 8곳의 답 300편이 끝났거나 곧 끝나는 앱 8개를 65번 추천했어요. 발란은 파산한 뒤에도 50편 중 22편이 추천했고(네이버 AI 탭은 7주 내내), 챗GPT는 한 번도 추천하지 않았어요.
- 무엇을 할 수 있나요: 받은 답을 붙여 넣으면 끝난 앱을 찾고, AI에게 다시 물어볼 말을 만들어 줘요. 글은 브라우저 밖으로 나가지 않아요.

## 데이터

출처: [GenRank.com](https://www.genrank.com)

| 하는 일 | 파일 |
| --- | --- |
| GenRank.com API v2에서 새로 잰 주를 받아 이어 세기 (`GET https://www.genrank.com/api/v2/questions/{slug}/results?language=ko`) | `lib/genrank.ts` |
| 답 한 편이 끝난 앱을 추천했는지, 끝났다고 알려 줬는지 가리는 규칙 | `lib/judge.mjs` |
| 받아 둔 답에서 횟수만 뽑아 저장하기 | `scripts/build-data.mjs` → `data/answers.json` |
| 끝난 날짜와 근거 주소 | `data/ended.json`, `data/more-ended.json` |
| 앱 이름, 스토어 주소, 마지막 업데이트 날짜 | `data/apps.json` |

서버는 6시간마다 새 주가 있는지 묻고, 있으면 화면의 숫자를 모두 다시 세요. 받지 못하면 저장해 둔 값을 보여 줘요. AI 답 원문은 저장소에 없어요.

## 돌리기

```
npm install
npm run dev
```

`.env.local`에 `GENRANK_API_KEY`를 넣으면 새 주를 받아요. 없어도 저장해 둔 값으로 돌아가요.

```
npm test          # 세는 규칙, 숫자, 날짜, 붙여 넣기
npm run test:e2e  # 휴대폰과 PC 화면, 뒤로 가기, 키보드, 새 주, 받지 못했을 때
```

## 쓴 도구와 AI가 맡은 범위

주제와 방향, 화면을 고르는 일은 만든 사람이 했어요. 코드와 문구 초안, AI 답을 읽고 분류하는 일, 끝난 날짜를 찾는 일은 Claude가 맡았어요. 화면은 Next.js와 React, 글꼴은 원티드 산스예요.

앱 아이콘의 권리는 각 회사에 있고, 이 사이트와 관계없어요.
