import { Home } from '../../components/Home.tsx';
import { fresh, kst } from '../../lib/genrank.ts';
import { meta } from '../../lib/meta.ts';
export const revalidate = 3600;
export const metadata = meta('/my', '내가 쓰는 앱 가운데 끝난 앱이 있는지 보기', '쓰는 앱을 골라 두면 끝난 앱과 곧 끝나는 앱을 알려 줘요. 다시 오면 그사이 끝난 앱부터 보여 주고, 끝나는 날을 캘린더에 넣을 수 있어요. 고른 앱은 이 브라우저에만 저장돼요.', '/og/my.jpg');
export default async function Page() { return <Home {...await fresh()} first="my" today={kst(new Date()).today} />; }
