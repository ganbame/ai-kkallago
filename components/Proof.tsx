// 끝나는 날을 확인한 곳. 휴대폰에서는 곳 이름만 보이고, 읽어 주는 이름에는 전체 말이 남는다
export const Proof = ({ href, by }: { href: string; by: string }) => <a href={href} target="_blank" rel="noreferrer">{by}<span className="tail">에서 확인하기</span></a>;
