// 끝나는 날을 캘린더에 넣는 파일
import { KNOWN_DEAD } from '../../../../lib/check.ts';
import { calendar } from '../../../../lib/my.ts';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, e = KNOWN_DEAD.find(e => e.id === id); if (!e) return new Response('없는 앱이에요', { status: 404 });
  return new Response(calendar(e), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${id}.ics"; filename*=UTF-8''${encodeURIComponent(`${e.n} 끝나는 날.ics`)}`, 'Cache-Control': 'public, max-age=0, s-maxage=86400' } });
}
