import { notFound } from 'next/navigation';
import { Home } from '../../components/Home.tsx';
import { TOPICS, topicOf } from '../../lib/facts.ts';
import { fresh, kst } from '../../lib/genrank.ts';
import { topicMeta } from '../../lib/meta.ts';
export const revalidate = 3600, dynamicParams = false;
type P = { params: Promise<{ topic: string }> };
export const generateStaticParams = () => TOPICS.map(t => ({ topic: t.k }));
export async function generateMetadata({ params }: P) { const { topic } = await params, t = (await fresh()).topics.find(t => t.k === topic); return t ? topicMeta(t, kst(new Date()).today) : {}; }
export default async function Page({ params }: P) { const t = topicOf((await params).topic); if (!t) notFound(); return <Home {...await fresh()} first={t.k} today={kst(new Date()).today} />; }
