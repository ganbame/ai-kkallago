import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { MoreGlyphs } from '../components/MoreGlyphs.tsx';
import './globals.css';
import { SITE, SITE_URL } from '../lib/site.ts';
// 이 사이트에 적힌 글자만 남긴 원티드 산스 한 파일. 만드는 법은 scripts/font.py
const font = localFont({ src: './fonts/site.woff2', weight: '500 600', display: 'swap', variable: '--site-font', adjustFontFallback: false });
export const metadata: Metadata = { metadataBase: new URL(SITE_URL), title: SITE };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f0813f' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ko" className={font.variable}><body>{children}<MoreGlyphs /><noscript><style>{'.sheet-in,.scene{position:static}.scene{display:flex;flex-wrap:wrap;gap:12px;padding:130px 16px 40px;justify-content:center}.stage{height:auto;max-height:none}.app{position:static;opacity:1;width:80px}.app img{width:80px;height:80px}.title{position:static;transform:none}.w,.tag,.playing .end,.talk,.told{opacity:1}.tag,.play,.playing .end{position:static}.playing .app,.playing .tag,.playing .tag b{visibility:visible}.playing .ask{top:70px}.playing .title h1{white-space:normal}.playing .title{transform:none}.told .w,.talk .w{opacity:1}.told{height:auto;margin-top:8px}.act{display:block;margin-top:24px}.acts{display:block}.seat,.shelf{display:none}'}</style></noscript></body></html>;
}
