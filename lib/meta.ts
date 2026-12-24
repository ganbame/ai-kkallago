import type { Metadata } from 'next';
import { SITE } from './site.ts';
import { APPS, TOPICS, dayOf, deadIn, days, deadWords, endedOf, eun, fullName, isOver, latest, topicOf, totals, type AppId, type Topic } from './facts.ts';
export function meta(path: string, title: string, description: string, image: string): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return { title: { absolute: title }, description, alternates: { canonical: path }, openGraph: { title, description, url: path, siteName: SITE, locale: 'ko_KR', type: 'website', images }, twitter: { card: 'summary_large_image', title, description, images: [image] } };
}
export const homeMeta = (today: string, T: Topic[] = TOPICS) => { const sum = totals(T), top = latest(T); return meta('/', 'AI가 깔라는 대로 깔았더니, 끝난 앱이 섞여 있었어요', `AI 8곳의 답 ${sum.answers}편을 세어 보니 ${deadWords(today)} 앱을 ${sum.r}번 추천했고, 끝난 지 ${days(top.e, top.n)} 된 앱도 있었어요. 받은 답을 붙여 넣으면 끝난 앱을 찾아 줘요.`, '/og/home.jpg'); };
export function topicMeta(t: Topic, today: string) {
  const dead = deadIn(t).map(a => endedOf(a.id)!), names = dead.map(e => e.n).join(', ');
  return meta(`/${t.k}`, `${t.n} 앱 추천, AI가 말한 ${t.apps.length}개 중 ${dead.length}개는 ${dead.some(e => isOver(e, today)) ? '끝난' : '곧 끝나는'} 앱`, `‘${t.q}’라고 물었을 때 AI가 말한 앱 ${t.apps.length}개가 아직 쓸 수 있는지 확인했어요.${names && ` ${names}${dead.some(e => isOver(e, today)) ? '은(는) 끝난 앱이에요.' : '은(는) 곧 끝나요.'}`}`.replace(/(.)은\(는\)/, (_, c) => eun(c)), `/og/${t.k}.jpg`);
}
export function appMeta(id: AppId, today: string) {
  const e = endedOf(id), n = fullName(id), t = topicOf(TOPICS.find(t => t.apps.some(a => a.id === id))!.k)!;
  return e ? meta(`/app/${id}`, `${n}, 아직 쓸 수 있나요? ${dayOf(e)} ${isOver(e, today) ? e.kind : `${e.kind} 예정`}`, `${eun(n)} ${dayOf(e)}에 ${isOver(e, today) ? '끝난' : '끝나는'} 앱이에요. 그런데도 AI가 언제, 몇 번 추천했는지와 대신 쓸 수 있는 ${t.n} 앱을 볼 수 있어요.`, `/og/${id}.jpg`)
    : meta(`/app/${id}`, `${n}, 지금 쓸 수 있나요?${APPS[id].now ? ` 지금 이름은 ${APPS[id].now}` : ''}`, `${eun(n)} 지금 쓸 수 있는 앱이에요. 마지막 업데이트 날짜와, ‘${t.q}’라는 질문에 어느 AI가 말했는지 볼 수 있어요.`, `/og/${id}.jpg`);
}
// 화면 안에서 주제나 앱을 바꿨을 때의 브라우저 제목
export const titleOf = (m: Metadata) => (m.title as { absolute: string }).absolute;
