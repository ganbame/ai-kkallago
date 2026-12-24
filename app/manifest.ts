import type { MetadataRoute } from 'next';
import { SITE } from '../lib/site.ts';
export default function manifest(): MetadataRoute.Manifest {
  return { name: SITE, short_name: '깔라는 대로', lang: 'ko', start_url: '/my', display: 'standalone', background_color: '#f0813f', theme_color: '#f0813f', icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] };
}
