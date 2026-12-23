'use client';
export default function Oops({ reset }: { reset: () => void }) { return <main className="site info"><h1>화면을<br /> 그리지 못했어요</h1><p className="lead">다시 그려도 안 되면 잠시 뒤에 들어와 주세요.</p><div className="row"><button className="btn" onClick={reset}>다시 그리기</button></div></main>; }
