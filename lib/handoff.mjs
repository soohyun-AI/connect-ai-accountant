// `handoff`: opens a site in ELDO (or Ego Lite / Chrome) up to the login screen,
// hands off login to the user, and resumes automatically after Done / 됐어요.

export const SITES = {
  hometax: {
    obj: '홈택스를', name: '홈택스', url: 'https://www.hometax.go.kr',
    login: '공동·금융인증서, 간편인증, 아이디 중 편한 걸로 로그인',
    multi: '사업체가 둘이면 사업체마다 로그인해요. 지금 어느 사업체로 들어왔는지 알려 주세요.',
    after: '위쪽 검색창으로 받을 목록을 찾고 → 기간 → 조회 → 엑셀 내려받기. 받은 파일은 사업체 폴더(inbox/사업체 id/)에 저장해요',
  },
  gmail: {
    obj: '지메일을', name: '지메일', url: 'https://mail.google.com',
    login: '구글 계정으로 로그인',
    multi: '계정이 여러 개면 영수증이 오는 계정을 알려 주세요.',
    after: 'mail-queries 검색어로 찾고 → 영수증·인보이스 메일에서 .eml 또는 PDF를 사업체 폴더(inbox/사업체 id/mail/)에 저장해요',
  },
  naver: {
    obj: '네이버 메일을', name: '네이버 메일', url: 'https://mail.naver.com',
    login: '네이버 아이디로 로그인',
    multi: '아이디가 여러 개면 영수증이 오는 아이디를 알려 주세요.',
    after: '영수증, 결제, 세금계산서로 검색 → 원본 저장(.eml) 또는 PDF를 사업체 폴더(inbox/사업체 id/mail/)에 저장해요',
  },
  card: {
    obj: '카드사 홈페이지를', name: '카드사 홈페이지', url: null,
    login: '카드사 홈페이지나 앱에 로그인',
    multi: '카드가 여러 장이면 끝 4자리로 어느 사업체 카드인지 알려 주세요.',
    after: '이용내역 조회 → 기간 → 엑셀 내려받기 (해외 이용분 포함) 후 사업체 폴더(inbox/사업체 id/)에 저장해요',
  },
  bank: {
    obj: '은행 인터넷뱅킹을', name: '은행 인터넷뱅킹', url: null,
    login: '인증서나 간편인증으로 로그인',
    multi: '계좌가 여러 개면 끝 4자리로 어느 사업체 계좌인지 알려 주세요.',
    after: '거래내역 조회 → 기간 → 엑셀 저장 후 사업체 폴더(inbox/사업체 id/)에 저장해요',
  },
};

export const SAY_STOP = (s) => `${s.name} 로그인 화면 열어 뒀어요. 로그인 후 ELDO 상단 Done 버튼을 누르거나 '됐어요' 라고 말해 주시면 이어서 할게요.`;

export function handoffSteps(key) {
  const s = SITES[key];
  if (!s) throw new Error(`handoff: one of ${Object.keys(SITES).join(', ')}`);
  return {site: s, steps: [
    {who: '에이전트', title: '열기', text: `${s.obj} ELDO 브라우저에서 열어요${s.url ? ` (${s.url})` : ''}.`},
    {who: '에이전트', title: '핸드오프', text: `"${SAY_STOP(s)}"`, stop: true},
    {who: '사용자', title: '로그인', text: `${s.login}. ${s.multi}`},
    {who: '사용자', title: 'Done / 됐어요', text: "로그인이 끝나면 ELDO 상단 Done 버튼 또는 채팅에 '됐어요' 를 눌러 주세요."},
    {who: '에이전트', title: '이어서', text: `로그인 확인 후 ${s.after}.`},
  ], done: '받은 파일 목록을 정리하고 결과 탭을 열어 둔 채 마쳐요.'};
}
