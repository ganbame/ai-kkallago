import type { Metadata } from 'next';
import { Top } from '../components/Top.tsx';
export const metadata: Metadata = { title: { absolute: '없는 페이지예요' } };
export default function NotFound() { return <div className="site lost"><Top /><main className="info"><h1>여기에는<br /> 아무것도 없어요</h1><p className="lead">주소가 바뀌었거나 잘못 적혔을 수 있어요.</p><div className="row"><a className="btn" href="/">첫 화면으로 가기</a></div></main></div>; }
