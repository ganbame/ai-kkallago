import { SITE } from '../lib/site.ts';
export const Top = ({ topic, name }: { topic?: string; name?: string }) => <nav className="top" aria-label="이동"><a href={topic ? `/${topic}` : '/'}>{name ? `${name} 앱 모두 보기` : SITE}</a><a href="/check">내 답에서 끝난 앱 찾기</a></nav>;
