/** 가게 이름과 정보. 화면 제목, 앱 이름, 공유 문구, 하단 정보가 모두 여기서 나온다. 판매를 시작하기 전에 실제 정보로 바꾼다. */
export const shopInfo = {
  name: "THE MARGOT EDIT",
  /** 홈 표지에 크게 놓는 이름. 줄을 나누어 적는다. */
  masthead: ["THE", "MARGOT", "EDIT"],
  /** 검색 결과와 공유 미리보기에 나오는 한 문장. */
  description: "끝까지 써 본 것만 며칠 동안 여는 뷰티 공동구매.",
  /** 공동구매 상품의 이름 위와 홈 표지에 나오는 표시. 받는 대가가 다르면 사실대로 고친다. */
  disclosureLabel: "공동구매",
  disclosure: "팔리면 제가 판매 수수료를 받아요.",
  company: "마고에딧",
  owner: "홍길동",
  businessNumber: "000-00-00000",
  mailOrderNumber: "0000-지역-0000",
  address: "가게 주소",
  /** 하단에 나온다. 비우면 나오지 않는다. */
  hours: "문의 평일 11:00–17:00",
  phone: "010-0000-0000",
  email: "hello@example.com",
  /** 배송과 교환 안내. 상품 상세의 구매 버튼 아래에 나온다. 비우면 나오지 않는다. */
  delivery:
    "배송비 3,000원, 5만 원부터 무료예요. 받은 날부터 7일 안에 바꾸거나 돌려보낼 수 있어요.",
} as const;
