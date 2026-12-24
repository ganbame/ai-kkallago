// 이번 주 AI 답을 GenRank.com API에서 받아, 그 앱을 어떻게 말했는지만 짧게 돌려준다. 답 원문과 키는 내보내지 않는다
import { APPS, type AppId } from '../../../../lib/facts.ts';
import { saidNow } from '../../../../lib/genrank.ts';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!(id in APPS)) return Response.json({ ok: false }, { status: 404 });
  const said = await saidNow(id as AppId); return said ? Response.json({ ok: true, said }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400' } }) : Response.json({ ok: false }, { headers: { 'Cache-Control': 'no-store' } });
}
