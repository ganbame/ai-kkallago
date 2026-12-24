import { About } from '../../components/About.tsx';
import { fresh } from '../../lib/genrank.ts';
import { meta } from '../../lib/meta.ts';
export const metadata = meta('/about', '끝난 앱을 세는 방법과 만든 방법', 'GenRank.com이 잰 AI 답에서 끝난 앱을 어떻게 찾고 셌는지, 끝난 날짜는 어디서 확인했는지 적었어요.', '/og/about.jpg');
export const revalidate = 3600;
export default async function Page() { const f = await fresh(); return <About topics={f.topics} checkedAt={f.checkedAt} />; }
