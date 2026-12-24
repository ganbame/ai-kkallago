// 받은 답에서 앱 이름처럼 보이는 말을 고른다. 사전에 없는 앱도 다음 할 일(스토어 보기, 종료 소식 찾기)로 이어 주려고 쓴다.
// 이름마다 근거를 점수로 더한다: 번호 붙은 제목 1, 표의 앱 칸 2, 한글(영문)으로 두 번 적음 2, 한글 글 속 대문자 영어 1, 두 번 넘게 나옴 1. 2점이 넘어야 남긴다
const NO_HEAD =
  /^(특징|장점|단점|추천|요약|결론|참고|정리|주의|선택|이용|사용|구매|판매|거래|가격|비교|기준|상황|무료|유료|앱|어플|서비스|플랫폼|브랜드|한국|미국|일본|중국|해외|국내|글로벌|공식|핵심|주요|기본|기타|음악|영화|패션|명품|중고|의류|영어|독립|고음질|아이폰|안드로이드|갤럭시|윈도우|하나만|이런|간단|최신|차트|통신사|예산|초보|입문|어떤|만약|먼저|가장|다음|위 |그 |단순|또 |생활|가구|취미|예술|굿즈|시계|카드|직매입|전자기기|스마트폰|태블릿|스니커즈|구독|대형|유아|실시간|가성비|완독|학습|습관|일정|건강|개인|업무|협업|보안|지역|동네|자동|온라인|오프라인|모바일|데이터|기록|목표|목적|전문|일반|종합|전체|현재|월|연|매일|하루|빠른|쉬운|강력|직관|체계|맞춤|다양|여러|많은|식단|운동|수면|명상|번역|메모|노트|사진|영상|화상|수업|대화|채팅|소개팅|결혼|연애)/;
const NO_TAIL =
  /(하기|하세요|이라면|다면|려면|경우|때|분|분께|분들|방법|가이드|이유|기준|정책|수수료|기능|혜택|종류|품목|서비스|플랫폼|앱|범위|방식|사용자|이용자|판매자|구매자|콘텐츠|음악|영화|드라마|작품|브랜드|요금제|요금|가격|가격대|팁|조합|요약|대상|특징|장점|단점|추천|중심|위주|유형|구분|비교|후기|평점|링크|정보|확인|검수|감정|보상|결제|할인|구독|체험|거래|사기|예방|품질|음질|체크|포인트|체크포인트|질문|제안|방송|채널|강연|강의|전집|용품|가전|기기|음원|카탈로그|시리즈|관련|전용|무제한|가능|지원|제공|운영|진행|있음|없음|많음|좋음|높음|낮음|상품|제품|제거|조절|재생|다운로드|언어|제어|연동|동기화|배송|반품|환불|원서|가요|이용|관리|기록|분석|목록|설정|알림|습관|루틴|목적|수업|업무|보호|규모|정확도|지속성|데이터베이스|감량|단식|운동|트레이닝|추적|수정|매칭|인증|보안|소통용|협업용|친구|캘린더 뷰|버전|플랜|모드|도구|편집|필터|효과|백업|용량|공유|검색|저장|예약|상담|진료|처방|배달|장벽|차이|물량|반복|예산법|통합|성능|시스템|보정기|형)$/;
const LATIN_NO =
  /^(AI|PC|TV|OTT|UI|UX|OS|iOS|iPhone|iPad|Android|Windows|Mac|macOS|Apple|Google|Microsoft|Samsung|Tip|TIP|PDF|MAU|VIP|SNS|GPS|API|USB|GB|TB|MB|HD|UHD|DRM|FLAC|MP3|EQ|DB|FAQ|QR|SMS|OCR|URL|Web|App|Store|Play Store|App Store|Google Play|Play|Pro|Plus|Premium|Free|Basic|Lite|Best|Top|The|And|For|How|What|Why|Official|Wi-Fi|WiFi|Bluetooth|CarPlay|Android Auto|Apple Watch|Wear OS|Galaxy|Korea|English|Reddit|PCMag|Forbes|CNET|TechRadar|Tom's Guide|The Verge|Zapier|NYT|Wirecutter|B2B|B2C|C2C|RPM|BPM|HIIT|GPT|LLM|KPI|OK|ID|PIN|VPN|CD|LP|AAC|Hi-Fi|Hi-Res|CSV|HTML|PPT|Word|Excel|Q&A|ROI|IT|NFC|IP|TTS|STT|LG U\+|LGU\+|U\+|TV\+|SKT|LH|VR|AR|SF|BL|KB|GL|AS|NFT|K-POP|K-Pop|ASMR|TOP\d+|IPX\d*|Hz|kbps|Dolby Atmos|Voice Boost|Smart Speed|Boost|Music|Podcasts?|Casts?|RSS|DJ|AI DJ|HDR|4K|VOD|OST|Siri|Alexa|Bing|Auto|Speed|Silence|Tistory|PASS|USD|Very|Apple ID|Google Assistant|HomePod|IMDb|Amazon|Shopify|VILLAGE|TOEIC|ETS|YBM|Part|Point|SS|My Day|KBS|MBC|OCN|HBO|SBS|tvN|JTBC|CJ|LG|SK|KT)$/i;
// 혼자 서면 앱 이름일 수 없는 흔한 말
const COMMON =
  /^(직장인|학생|초등학생|중학생|고등학생|대학생|수험생|가족|어린이|아이|성인|시니어|부모|친구|연인|커플|1인 가구|자취생|여행자|메이크업|가치관|영양제|영양소|혈당|칼로리|위젯|피부|입술|셀카|셀카 보정|보정|디자인|큐레이션|직구|배송대행|핫딜|잡화|세금|배송비|뷰티|발송|트렌드|좋아요|과학|수학|숙제|국어|사회|자체 제작|판타지|무협|로맨스|액션|스릴러|공포|코미디|다큐|홈트|러닝|헬스장|헬스|요가|필라테스|걷기|달리기|사이클|수영|횟수|무게|거리|코칭|망각 주기|강점|약점|실거래가|시세|순위|점유율|종단간 암호화|완전 무료|부분 유료|미니멀리스트|형성|소회의실|학교|학원|회사|마블|스타워즈|픽사|한정판|취향|장르|시사|경제|역사|과학|교양|자기계발|키덜트|오리지널|애니메이션|돌비 애트모스|커버곡|발라드|힙합|인디|클래식|재즈|트로트|팝송|가요|신품|리테일러|병행수입|오픈마켓|백화점|편집숍|부티크|리셀|바로구매|스마트 스피드|공공도서관|목소리|성우|취침 타이머|배속|북마크|원스톱|서울|부산|경기|강남|일기|포모도로|칸반|자연어 입력|클라우드|이메일|문서|엑셀|스프레드시트|체중|체지방|혈압|심박수|만보기|물|스트레스|불면증|호흡|호흡법|백색소음|단어|문법|회화|발음|듣기|말하기|읽기|쓰기|원어민|교과서|강사|튜터|레벨|커리큘럼|게임|퀴즈|플래시카드|암기|시험|토익|토플|오픽|자격증|내비|내비게이션|버스|지하철|택시|기차|대중교통|주차|단속|과속|지도|경로|길찾기|전세|월세|매매|아파트|오피스텔|원룸|투룸|상가|토지|분양|대출|전화|문자|스팸|피싱|스미싱|차단|신고|은행|적금|예금|주식|펀드|보험|연금|지출|수입|소비|저축|자산|부채|통장|현금|포인트 적립|쿠폰|적립|이벤트|광고|커뮤니티|소셜|팔로우|댓글|프로필|사진첩|갤러리|앨범|템플릿|자막|배경음악|워터마크|컷 편집|합성|AI 낭독|간격 반복|간격 반복 시스템|스토리|손글씨|마크다운|배터리|이미지|아이패드|대여|매장|수동|수동 입력|내보내기|고화질|스티커|정식|야간|주간|모델|블록|객체|생성|전공|캐주얼|스피킹|리스닝|라이팅|리딩|제작|암호화|주기|사물|그래프 뷰|다중 대화|구글|네이버|카카오|애플|삼성|마이크로소프트|메타|아마존|고전|신작|신간|소설|장르소설|어학|독서|지식|서재|대본|예능|라디오|오디오북|전자책|팟캐스트|대안|커버|무대|리믹스|탐색|디깅|이어폰|기능성|편리성|독점|대체|카테고리|나눔|물물교환|공구|부품|신발|디지털|택배|택배 거래|직거래|블록버스터|다큐멘터리|시네필|마니아층|개봉|희귀작|희귀품|구성품|컨셉|바로가기|일간 차트|주간 차트|번개케어|번개페이|정품 신뢰도|부부|직장|미니|곡선|자료|의학|한식|전신|상체|하체|풍경|위인|오락|피드백|어휘력|클래스|공연|콘서트|뮤지컬|스포츠|마무리|유심|이심|로밍|특가|예시|자가|스쿼트|런지|푸시업|데드리프트|벤치프레스|플랭크|버피|스트레칭|체크리스트|끓인 물|약정 기간|대용량 파일|셀링|이공계|문과|이과|큐브|모의고사)$/;
const JOSA = '(?=$|[^가-힣A-Za-z0-9]|은|는|이|가|을|를|과|와|도|의|에|로|으로|랑|나|이나|만|부터|까지|처럼|보다|라|입니다|예요|이에요|앱)';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}+]/gu, '');
const tidy = (x: string) =>
  x
    .replace(/\\/g, '')
    .replace(/\([^)]*\)?|\[[^\]]*\]/g, '')
    .replace(/^\s*\d+[.)]\s*/, '')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+]+$/gu, '')
    .replace(/\s+(앱|어플)$/, '')
    .trim();
const lead = (s: string) => s.replace(/^(?:[가-힣]+(?:면|려면|으로는|에는|에서는|기엔)|반면|특히|또는|그리고|대표|만약) (?=\S)/, '');
export const okay = (s: string) =>
  !COMMON.test(s) &&
  s.length > 1 &&
  s.length <= 20 &&
  s.split(' ').length <= (/[가-힣]/.test(s) ? 3 : 4) &&
  !NO_HEAD.test(s) &&
  !NO_TAIL.test(s) &&
  !LATIN_NO.test(s) &&
  !/[?!.,:;"“”‘’%~→=]/.test(s.replace(/\.(com|fm|co|io|app|net|do|ai|me|tv|day)$/i, '')) &&
  !/^\d/.test(s) &&
  !(/[가-힣]/.test(s) && /(은|는|을|를|의|에|에서|로|으로|한|할|될|된|하는|되는|있는|없는|싶은|과|와|고|게|도|및|등|더|덜|잘|안|못) /.test(s)) &&
  !/ (등|외|및)$/.test(s) &&
  !/(은|는|을|를|에서|으로|하고|이고|하며|되며|습니다|해요|세요)$/.test(s);
const split = /\s*[,/·&]\s*|\s\+\s|\s(?:또는|및|와|과|vs\.?)\s/;
type One = { s: string; p: number; i: number; k: Set<string> };
export function names(raw: string, known: (s: string) => boolean = () => false): string[] {
  const text = raw
      .replace(/\]\([^)]*\)/g, ']')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[‘’'"“”]/g, '')
      .replace(/<br\s*\/?>/gi, ' '),
    P = new Map<string, One>(),
    knownSlot = new Set<string>();
  const put = (s: string, p: number, k: string) => {
    for (const x of s.split(split)) {
      const t = lead(tidy(x));
      if (!t) continue;
      if (known(t)) {
        if (k) knownSlot.add(k);
        continue;
      }
      if (!okay(t)) continue;
      const id = key(t);
      if (id.length < 2 || /[A-Za-z]\d[a-z]/.test(t) || /[a-z][0-9][A-Z]|[A-Z]{2}[a-z]+[A-Z0-9]|[a-z]{2}[A-Z]{2,}/.test(t)) continue;
      const o = P.get(id) ?? P.set(id, { s: t, p: 0, i: P.size, k: new Set() }).get(id)!;
      if (!o.k.has(k)) {
        o.p += p;
        o.k.add(k);
      }
    }
  };
  let head: { i: number } | null = null;
  // 화면에서 끌어 복사한 표는 칸 사이가 탭이다
  const slots: { t: string; k: string; b: boolean }[] = []; // '1. 이름: 설명'처럼 목록이나 제목 맨 앞에 놓인 이름
  const lines = text.replace(/\t/g, ' | ').split('\n');
  for (const [at, l] of lines.entries()) {
    if ((l.match(/\|/g) ?? []).length > 1 || (head && / \| /.test(l))) {
      const c = l
        .replace(/^\s*\||\|\s*$/g, '')
        .split('|')
        .map(x => x.replace(/\*\*/g, '').trim());
      if (c.every(x => /^:?-+:?$/.test(x))) continue;
      if (!head) {
        let i = c.findIndex(x => /(앱|서비스|플랫폼|어플|사이트|쇼핑몰|이름|프로그램|메신저)( ?이름|명)?$/.test(x));
        if (i < 0) i = c.findIndex(x => /^(추천|대표)/.test(x) && !/(대상|이유|목적|상황)/.test(x));
        head = { i };
        if (i >= 0 || c.some(x => /(특징|장점|추천|이유|가격|요금|기능)/.test(x))) continue;
      }
      if (head.i >= 0) c[head.i] && put(c[head.i], 2, 'T');
      else put(c[0], 1, 't');
      continue;
    }
    if (l.trim()) head = null;
    const h = /^\s*#{1,6}\s+(.*)$/.exec(l),
      b = /^(\s*)([-*•①-⑳·▶▷■□●○✔✓☑]|\p{Extended_Pictographic}\uFE0F?|\d\uFE0F?\u20E3|\d+[.)])\s+(.*)$/u.exec(l),
      t = (h ? h[1] : b ? b[3] : l).trim(),
      kind = h ? (/^\W*\d+[.)]/.test(h[1]) ? 'hn' : 'h') : b ? (/\d/.test(b[2]) ? 'n' : 'b') : 'p';
    const bolds = [...t.matchAll(/\*\*([^*]+)\*\*/g)];
    if (h || bolds[0]?.index === 0 || b) {
      const lead = (h ? t.replace(/\*\*/g, '') : bolds[0]?.index === 0 ? bolds[0][1] : t).split(/\s*[:：–—]\s*|\s-\s/);
      if (h || bolds[0]?.index === 0 || lead.length > 1 || t.length < 24) put(lead[0], 1, kind + '0');
      if (/^h?n/.test(kind) ? lead.length > 1 || h || t.length < 24 : b && lead.length > 1 && !b[1]) slots.push({ t: lead[0], k: kind + '0', b: kind === 'b' });
      if (lead.length > 1 && (h || bolds[0]?.index === 0) && lead[1]) put(lead[1], 1.5, kind + '1');
    }
    // 표시 기호 없이 붙여 넣은 글: '이름: 설명'이나, 설명 위에 혼자 놓인 짧은 줄
    if (!h && !b && !bolds.length) {
      const m = /^([^:：.!?]{2,40}?)\s*[:：]\s*(.*)$/.exec(t);
      if (m) {
        put(m[1], 1, 'p0');
        if (m[2].length < 24) put(m[2], 1, 'p1');
      } else if (t.length > 1 && t.length < 24 && !/[.!?]$/.test(t) && lines.slice(at + 1).find(x => x.trim())?.trim().length! > 24) put(t, 1, 'p0');
    }
    for (const m of bolds) if (m.index && !h) put(m[1].split(/\s*[:：]\s*/)[0], 1, 'i');
    for (const m of t.matchAll(/(?:추천(?: 앱)?|대표(?: 앱)?|앱)\s*[:：]\s*([^.\n]{2,60})/g)) put(m[1].replace(/\*\*/g, ''), 1.5, 'c');
  }
  // 앱 이야기에서 같은 꼴로 둘 넘게 이어지는 목록의 맨 앞은 이름일 때가 많다. 점 목록은 특징을 나열할 때도 쓰므로, 번호 목록이 없을 때만 본다
  const nums = slots.filter(x => !x.b), L = nums.length > 1 ? nums : slots.filter(x => x.b), fine = L.filter(x => { const t = lead(tidy(x.t)); return known(t) || okay(t); }).length;
  if (/앱|어플|플랫폼/.test(text) ? L.length > 1 : L.length > 2 && fine === L.length) for (const x of L) put(x.t, 1, x.k + '+');
  const flat = text.replace(/\*\*|__|`/g, '');
  // 한글(영문)이나 영문(한글)로 두 번 적은 말은 거의 이름이다
  for (const m of flat.matchAll(/([가-힣A-Za-z0-9+]+(?: [가-힣A-Za-z0-9+]+){0,2}) ?\(([A-Za-z][A-Za-z0-9+.' -]{1,24}|[가-힣]{2,12})\)/g)) {
    const ko = /[가-힣]/.test(m[1]),
      en = /[A-Za-z]/.test(m[2]);
    if (ko === en) {
      let w = m[1].split(' ');
      while (w.length > 1 && !okay(w.join(' '))) w = w.slice(1);
      const n = w.join(' ');
      if (!LATIN_NO.test(m[2])) put(n, 2, 'x');
    }
  }
  // 한글 글 속에 대문자로 시작하는 영어 낱말
  if ((flat.match(/[가-힣]/g) ?? []).length > 20)
    for (const m of flat.matchAll(/(?<![가-힣A-Za-z(/.@+-])[A-Z][A-Za-z0-9+]*(?:[ -](?:[A-Z][A-Za-z0-9+]*|to|of|the|Do|for))*\+?(?![A-Za-z])/g)) put(m[0], 1, 'L');
  for (const o of P.values()) {
    const re = /^[\x20-\x7e]+$/.test(o.s) ? new RegExp(`(?<![A-Za-z])${esc(o.s)}(?![A-Za-z])`, 'g') : new RegExp(`(?<![가-힣A-Za-z])${esc(o.s)}${JOSA}`, 'g');
    const n = (flat.match(re) ?? []).length;
    if (n > 1) o.p += 1;
    if (n > 3) o.p += 0.5;
    if ([...o.k].some(k => knownSlot.has(k) && !/[Lix]/.test(k))) o.p += 1; // 아는 앱과 같은 자리에 놓였다
    if (new RegExp(`${esc(o.s)} ?(앱|어플)`).test(flat)) o.p += 0.5;
    if (/[가-힣]/.test(o.s) && o.s.includes(' ') && !o.k.has('x')) o.p -= 0.5;
  }
  return [...P.values()]
    .filter(o => o.p >= 2)
    .sort((a, b) => a.i - b.i)
    .map(o => o.s);
}
