'use client';
import { useEffect } from 'react';
// 먼저 받는 글꼴에는 이 사이트에 적힌 글자만 있다. 붙여 넣은 글처럼 다른 글자가 나올 때를 위해 나머지 조각의 목록을 나중에 받는다.
// 입력 칸을 누르면 바로, 아니면 첫 화면이 다 뜨고 한가할 때 받는다. 조각 파일은 그 글자가 실제로 화면에 나올 때만 받는다
export function MoreGlyphs() {
  useEffect(() => {
    let id = 0, done = false; const go = () => { if (done) return; done = true; off(); void import('wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css'); };
    const later = () => { id = window.setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 3000 }) : go()), 4000); }, off = () => { clearTimeout(id); removeEventListener('load', later); removeEventListener('focusin', go); };
    if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true }); addEventListener('focusin', go); return off;
  }, []);
  return null;
}
