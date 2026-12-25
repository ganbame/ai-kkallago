// 맞히기 결과가 나올 때쯤 알려 주는 캘린더 파일
import { pack, remindable, reminder, unpack } from '../../../../lib/guess.ts';
import { SITE_URL } from '../../../../lib/site.ts';
export async function GET(q: Request, { params }: { params: Promise<{ week: string }> }) {
  const { week } = await params; if (!remindable(week)) return new Response('없는 주예요', { status: 404 });
  const s = unpack(new URL(q.url).searchParams.get('g')); // 검사를 통과한 값만 주소에 다시 적는다
  return new Response(reminder(week, `${SITE_URL}/#guess${s ? `=${pack(s)}` : ''}`), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="guess-${week}.ics"`, 'Cache-Control': 'public, max-age=0, s-maxage=86400' } });
}
