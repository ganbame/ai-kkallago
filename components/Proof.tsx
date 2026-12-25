// 끝나는 날을 확인한 곳. 휴대폰에서는 이름이 길어 줄이 넘치므로 짧게 적고, 어디인지는 읽어 주는 이름에 남긴다
export const Proof = ({ href, by }: { href: string; by: string }) => <a href={href} target="_blank" rel="noreferrer"><span className="full">{by}에서 확인하기</span><span className="short" aria-hidden="true">근거 보기</span></a>;
