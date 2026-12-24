import { Home } from '../components/Home.tsx';
import { fresh, kst } from '../lib/genrank.ts';
import { homeMeta } from '../lib/meta.ts';
export const revalidate = 3600;
export const generateMetadata = async () => homeMeta(kst(new Date()).today, (await fresh()).topics);
export default async function Page() { return <Home {...await fresh()} first="luxury" today={kst(new Date()).today} />; }
