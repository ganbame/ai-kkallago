import type { ReactNode } from 'react';
// 숫자의 근거는 눌러야 나온다. 화면에는 제목과 그림만 두고, 센 방법과 GenRank.com 원문은 이 안에 모은다
export const Why = ({ children, label = '근거 보기' }: { children: ReactNode; label?: string }) => <details className="whys"><summary>{label}</summary><div>{children}</div></details>;
