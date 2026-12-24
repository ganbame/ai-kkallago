// GenRank.com에 새로 잰 주가 있는지 확인한다. 화면이 열린 뒤에 부른다. GenRank.com에는 6시간에 한 번만 묻는다
import { fresh } from '../../../lib/genrank.ts';
// 한 번 계산한 답은 배포망에 두고 여러 사람에게 바로 보낸다. 받지 못했을 때의 답은 남겨 두지 않는다
const CACHE = 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400';
export const dynamic = 'force-dynamic';
export async function GET(q: Request) {
  const f = await fresh(), have = new URL(q.url).searchParams.get('have') ?? ''; if (!f.checkedAt) return Response.json({ ok: false }, { headers: { 'Cache-Control': 'no-store' } });
  const week = f.topics[0].weeks.at(-1)!; return Response.json({ ok: true, week, checkedAt: f.checkedAt, topics: week > have ? f.topics : undefined }, { headers: { 'Cache-Control': CACHE } });
}
