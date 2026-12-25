import { SITE } from '../lib/site.ts';
export const Top = ({ topic, name, here }: { topic?: string; name?: string; here?: 'check' }) => <nav className="top" aria-label="이동"><a href={topic ? `/${topic}` : '/'}>{name ? `${name} 앱 모두 보기` : SITE}</a>{here === 'check' ? <a href="/my">내 앱</a> : <a href="/check">내 답에서 끝난 앱 찾기</a>}</nav>;
