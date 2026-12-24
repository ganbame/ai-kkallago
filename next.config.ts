import type { NextConfig } from 'next';
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const config: NextConfig = {
  distDir: process.env.NEXT_DIST ?? '.next', poweredByHeader: false, reactStrictMode: true, turbopack: { root: import.meta.dirname },
  // 그림은 하루 동안 다시 묻지 않고 쓰고, 그 뒤 일주일은 옛 것을 먼저 보여 주면서 새로 받는다
  async headers() { return [{ source: '/:dir(icons|og)/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] }, { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: csp }] : [])] }]; },
};
export default config;
