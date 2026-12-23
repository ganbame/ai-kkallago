import type { MetadataRoute } from 'next';
import { APPS, CHECKED, TOPICS } from '../lib/facts.ts';
import { SITE_URL } from '../lib/site.ts';
export default function sitemap(): MetadataRoute.Sitemap { return ['', ...TOPICS.map(t => `/${t.k}`), '/my', '/check', '/about', ...Object.keys(APPS).map(id => `/app/${id}`)].map(p => ({ url: SITE_URL + p, lastModified: CHECKED })); }
