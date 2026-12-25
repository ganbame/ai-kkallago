import { Check } from '../../components/Check.tsx';
import { Foot } from '../../components/Foot.tsx';
import { Top } from '../../components/Top.tsx';
import { fresh, kst } from '../../lib/genrank.ts';
import { meta } from '../../lib/meta.ts';
export const revalidate = 3600;
export const metadata = meta('/check', 'AI가 추천한 앱, 아직 쓸 수 있는지 확인하기', 'AI가 해 준 답을 붙여 넣으면 이미 끝난 앱을 찾아 주고, AI에게 다시 물어볼 말까지 만들어 줘요. 글은 브라우저 밖으로 나가지 않아요.', '/og/check.jpg');
export default async function Page() { const f = await fresh(); return <div className="site alone"><Top here="check" /><main><Check topics={f.topics} soon={f.soon} today={kst(new Date()).today} h="h1" /></main><Foot week={f.topics[0].weeks.at(-1)!} checkedAt={f.checkedAt} /></div>; }
