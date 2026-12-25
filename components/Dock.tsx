'use client';
import { useEffect, useState } from 'react';
import { calmNow } from './Stage.tsx';
// 휴대폰에서 다시 위로 올릴 때 엄지 자리에 나오는 단추. 읽어 내려가는 동안에는 글을 가리지 않게 숨고, 첫 화면이나 붙여 넣는 칸이 보여도 숨는다
export function Dock() {
  const [far, setFar] = useState(false), [up, setUp] = useState(false), on = far && up;
  useEffect(() => {
    const L = ['.top-screen', '#check', '.foot'].map(s => document.querySelector(s)).filter(e => !!e), seen = new Set<Element>(L);
    const o = new IntersectionObserver(E => { E.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); setFar(!seen.size); }); L.forEach(e => o.observe(e));
    let y = scrollY; const move = () => { const d = scrollY - y; if (Math.abs(d) < 12) return; y = scrollY; setUp(d < 0); }; addEventListener('scroll', move, { passive: true });
    return () => { o.disconnect(); removeEventListener('scroll', move); };
  }, []);
  return <div className={`dock${on ? ' on' : ''}`} inert={!on}><button className="btn" type="button" onClick={() => document.getElementById('check')?.scrollIntoView({ behavior: calmNow() ? 'auto' : 'smooth' })}>받은 답 확인하기</button></div>;
}
