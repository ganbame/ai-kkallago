'use client';
import { useEffect, useState } from 'react';
import { calmNow } from './Stage.tsx';
// 휴대폰에서 아래로 내려가는 동안 엄지 자리에 떠 있는 단추. 첫 화면과 붙여 넣는 칸이 보이면 숨는다
export function Dock() {
  const [on, set] = useState(false);
  useEffect(() => {
    const L = ['.top-screen', '#check', '.foot'].map(s => document.querySelector(s)).filter(e => !!e), seen = new Set<Element>(L);
    const o = new IntersectionObserver(E => { E.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); set(!seen.size); }); L.forEach(e => o.observe(e)); return () => o.disconnect();
  }, []);
  return <div className={`dock${on ? ' on' : ''}`} inert={!on}><button className="btn" type="button" onClick={() => document.getElementById('check')?.scrollIntoView({ behavior: calmNow() ? 'auto' : 'smooth' })}>받은 답 확인하기</button></div>;
}
