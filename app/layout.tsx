import type { Metadata, Viewport } from 'next';
import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
import './globals.css';
import { SITE, SITE_URL } from '../lib/site.ts';
export const metadata: Metadata = { metadataBase: new URL(SITE_URL), title: SITE };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f0813f' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>{children}<noscript><style>{'.scene{position:static;display:flex;flex-wrap:wrap;gap:12px;padding:130px 16px 40px;justify-content:center}.stage{height:auto;max-height:none}.app{position:static;opacity:1;width:80px}.app img{width:80px;height:80px}.title{position:static;transform:none}.w,.tag{opacity:1}.tag{position:static}'}</style></noscript></body></html>;
}
