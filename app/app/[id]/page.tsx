import { notFound } from 'next/navigation';
import { AppInfo } from '../../../components/AppInfo.tsx';
import { Foot } from '../../../components/Foot.tsx';
import { Top } from '../../../components/Top.tsx';
import { APPS, TOPICS, type AppId } from '../../../lib/facts.ts';
import { fresh, kst, saidNow } from '../../../lib/genrank.ts';
import { appMeta } from '../../../lib/meta.ts';
export const revalidate = 3600, dynamicParams = false;
type P = { params: Promise<{ id: string }> };
export const generateStaticParams = () => Object.keys(APPS).map(id => ({ id }));
export async function generateMetadata({ params }: P) { const { id } = await params; return id in APPS ? appMeta(id as AppId, kst(new Date()).today) : {}; }
export default async function Page({ params }: P) {
  const { id } = await params; if (!(id in APPS)) notFound();
  const [f, said] = await Promise.all([fresh(), saidNow(id as AppId)]), t = TOPICS.find(t => t.apps.some(a => a.id === id))!;
  return <div className="site" style={{ '--c': t.c } as React.CSSProperties}><Top topic={t.k} name={t.n} /><main><AppInfo id={id as AppId} said={said ?? undefined} topics={f.topics} today={kst(new Date()).today} h="h1" /></main><Foot week={f.topics[0].weeks.at(-1)!} slug={t.slug} checkedAt={f.checkedAt} /></div>;
}
