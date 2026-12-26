/**
 * 견본 상점의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. 카테고리와 상품의 `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈만 쓴다.
 */
type Option = { name: string; values: string[] };
export type SampleItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  /** 옵션마다 값을 모두 곱해 SKU 를 만든다. 비우면 옵션 없는 상품 하나다. */
  options?: Option[];
  /** 품절로 보일 옵션 조합. 값을 `/` 로 잇는다. */
  soldOut?: string[];
  /** 옵션 값에 붙이는 색과 사진. */
  swatches?: { value: string; color?: string; image?: string }[];
  scenes?: { image: string; title: string; text: string }[];
  facts?: [name: string, value: string][];
  table?: { title: string; columns: string[]; rows: string[][] };
  /**
   * 공동구매 일정. 견본은 언제 열어도 살아 있도록 오늘에서 며칠 떨어졌는지로 적는다(-1 은 어제, 0 은 오늘).
   * 10:00 에 열고 23:59 에 닫는다. 실제 날짜로 바꿀 때는 `at` 에 한국 시간을 그대로 적는다.
   * 비우면 늘 파는 상품이 된다.
   */
  rounds?: (
    | { days: [opens: number, closes: number, ships: number]; limit?: number }
    | {
        /** 예: ["2027-03-02 10:00", "2027-03-05 23:59", "2027-03-09"] */
        at: [opens: string, closes: string, ships: string];
        limit?: number;
        total?: number;
      }
  )[];
  /** 왜 골랐는지 직접 쓴 메모. */
  memo?: { image?: string; title: string; text: string };
  /** 광고·협찬 상품이면 표시와 받은 대가를 적는다. 비우면 공동구매 수수료 문장이 나온다. */
  disclosure?: { label: string; text: string };
};

/** 견본 사진의 크기. 여기 없는 파일은 세로 4:5 상품 사진(960×1200)으로 본다. */
export const pictureSizes: Record<string, [width: number, height: number]> = {
  "cover-1.webp": [1774, 887],
  "cover-2.webp": [1774, 887],
  "cover-3.webp": [1774, 887],
  ...Object.fromEntries(
    [
      "water-serum",
      "wrap-cream",
      "veil-cushion",
      "blur-lip",
      "cleansing-balm",
      "hand-cream",
      "body-oil",
      "face-mist",
      "mauve-palette",
      "brush-set",
      "toner-pad",
      "hair-essence",
      "blush-stick",
      "satin-pouch",
    ].map((id) => [`${id}-memo.webp`, [900, 900]]),
  ),
};

export const categories = [
  { id: "skin", name: "스킨케어", image: "water-serum.webp" },
  { id: "makeup", name: "메이크업", image: "blur-lip.webp" },
  { id: "body-hair", name: "바디·헤어", image: "body-oil.webp" },
  { id: "tool", name: "도구", image: "brush-set.webp" },
];

/** 화장품법에 따라 적어야 하는 정보. 지어내지 않고 자리만 둔다. */
const legal: [string, string][] = [
  ["전성분", "정보 미제공"],
  ["기능성 여부", "정보 미제공"],
  ["사용기한", "정보 미제공"],
  ["제조·책임판매업자", "정보 미제공"],
];

export const items: SampleItem[] = [
  {
    id: "water-serum",
    name: "모닝 워터 세럼",
    category: "skin",
    price: 32000,
    description:
      "세안 직후 바르는 묽은 세럼. 향이 거의 없고 마무리가 가벼워요.",
    images: ["water-serum.webp", "water-serum-texture.webp"],
    rounds: [{ days: [-1, 3, 7] }, { days: [-31, -27, -23] }],
    memo: {
      image: "water-serum-memo.webp",
      title: "쿠션을 바르기 전 두 방울",
      text: "세안 후 물기가 살짝 남은 얼굴에 두 방울을 얇게 펴 발라요. 묽은 제형이라 손바닥에 먼저 덜면 양을 조절하기 편해요.",
    },
    facts: [
      ["용량", "30ml"],
      ["제형", "물처럼 묽은 세럼"],
      ["사용 시점", "세안 뒤 첫 단계, 아침과 저녁"],
      ...legal,
    ],
  },
  {
    id: "veil-cushion",
    name: "베일 쿠션",
    category: "makeup",
    price: 36000,
    description: "세미 매트 쿠션 본품과 리필 각 12g, 퍼프 2장 구성입니다.",
    images: ["veil-cushion.webp", "veil-cushion-texture.webp"],
    options: [
      { name: "색상", values: ["17 포슬린", "21 아이보리", "23 샌드"] },
    ],
    swatches: [
      { value: "17 포슬린", color: "#f0dccb" },
      { value: "21 아이보리", color: "#e8cdb5" },
      { value: "23 샌드", color: "#d9b696" },
    ],
    rounds: [{ days: [-2, 1, 5], limit: 2 }],
    memo: {
      image: "veil-cushion-memo.webp",
      title: "얇게 두 번, 가벼운 커버",
      text: "퍼프로 얼굴 전체에 얇게 두드리고 커버가 필요한 곳에 한 번 더 덧발라요.\n\n점이나 진한 잡티는 비칠 수 있어요.",
    },
    facts: [
      ["용량", "12g + 리필 12g"],
      ["마무리", "살짝 촉촉한 세미 매트"],
      ["구성", "본품, 리필, 퍼프 2장"],
      ...legal,
    ],
    table: {
      title: "색 고르기",
      columns: ["색상", "이런 분께"],
      rows: [
        ["17 포슬린", "밝고 붉은 기가 적은 피부"],
        ["21 아이보리", "중간 밝기의 피부"],
        ["23 샌드", "차분하고 노란 기가 있는 피부"],
      ],
    },
  },
  {
    id: "blur-lip",
    name: "소프트 블러 립",
    category: "makeup",
    price: 24000,
    description:
      "입술 가장자리를 손끝으로 가볍게 두드리면 경계가 부드럽게 흐려져요. 마무리는 보송해요.",
    images: [
      "blur-lip.webp",
      "blur-lip-rosewood.webp",
      "blur-lip-mauve.webp",
      "blur-lip-texture.webp",
    ],
    options: [{ name: "색상", values: ["말린 자두", "로즈우드", "모브 누드"] }],
    swatches: [
      { value: "말린 자두", color: "#7c4056", image: "blur-lip.webp" },
      { value: "로즈우드", color: "#b06a6e", image: "blur-lip-rosewood.webp" },
      { value: "모브 누드", color: "#b98d97", image: "blur-lip-mauve.webp" },
    ],
    rounds: [{ days: [-1, 4, 8] }],
    memo: {
      image: "blur-lip-memo.webp",
      title: "말린 자두부터 모브 누드까지",
      text: "진한 자두빛은 말린 자두, 붉은 장밋빛은 로즈우드, 차분한 분홍빛은 모브 누드예요.\n\n입술이 많이 트면 각질이 도드라질 수 있어요. 립밤을 먼저 바르고 잠시 뒤에 립스틱을 덧발라요.",
    },
    facts: [
      ["용량", "3.4g"],
      ["마무리", "보송한 블러"],
      ["지우기", "립 리무버나 클렌징 밤"],
      ...legal,
    ],
  },
  {
    id: "cleansing-balm",
    name: "셔벗 클렌징 밤",
    category: "skin",
    price: 27000,
    description: "손의 온기에 오일처럼 녹는 셔벗 제형의 클렌징 밤입니다.",
    images: ["cleansing-balm.webp", "cleansing-balm-texture.webp"],
    rounds: [{ days: [-3, 0, 4], limit: 3 }],
    memo: {
      image: "cleansing-balm-memo.webp",
      title: "물 묻히기 전에 한 스푼",
      text: "함께 든 주걱으로 밤을 떠서 마른 얼굴에 부드럽게 문질러요. 메이크업과 섞여 오일처럼 풀리면 물로 헹궈요.",
    },
    facts: [
      ["용량", "100ml"],
      ["제형", "녹아서 오일이 되는 밤"],
      ["구성", "본품, 작은 주걱"],
      ...legal,
    ],
  },
  {
    id: "wrap-cream",
    name: "나이트 랩 크림",
    category: "skin",
    price: 39000,
    description: "저녁 스킨케어 마지막에 바르는 도톰한 크림입니다.",
    images: ["wrap-cream.webp", "wrap-cream-texture.webp"],
    rounds: [{ days: [-1, 5, 9] }, { days: [-38, -34, -30] }],
    memo: {
      image: "wrap-cream-memo.webp",
      title: "볼만 건조한 날에는",
      text: "얼굴 전체에 바르기엔 묵직할 수 있어요. 그럴 때는 건조한 볼에만 얇게 펴 발라요.",
    },
    facts: [
      ["용량", "50ml"],
      ["제형", "도톰한 크림"],
      ["사용 시점", "저녁 마지막 단계"],
      ...legal,
    ],
  },
  {
    id: "hand-cream",
    name: "글러브 핸드크림",
    category: "body-hair",
    price: 16000,
    description: "은은한 비누 향의 핸드크림. 바른 뒤에 번들거림이 적어요.",
    images: ["hand-cream.webp", "hand-cream-texture.webp"],
    rounds: [{ days: [-2, 2, 6], limit: 5 }],
    disclosure: {
      label: "광고",
      text: "제품과 광고비를 받고 소개합니다.",
    },
    memo: {
      image: "hand-cream-memo.webp",
      title: "양 조절이 쉬운 알루미늄 튜브",
      text: "아래쪽부터 조금씩 말아 올리면 남은 크림까지 짜기 편해요. 가방 속에서는 튜브가 쉽게 구겨질 수 있어요.",
    },
    facts: [
      ["용량", "50ml"],
      ["향", "옅은 비누 향"],
      ["용기", "알루미늄 튜브"],
      ...legal,
    ],
  },
  {
    id: "body-oil",
    name: "린넨 바디 오일",
    category: "body-hair",
    price: 34000,
    description: "마른 리넨 향이 은은한 바디 오일입니다.",
    images: ["body-oil.webp"],
    rounds: [{ days: [2, 6, 10] }],
    memo: {
      image: "body-oil-memo.webp",
      title: "샤워 직후 두 번 펌핑",
      text: "수건으로 물기를 다 닦기 전에 오일을 두 번 펌핑해 팔과 다리에 가볍게 펴 발라요.",
    },
    facts: [["용량", "150ml"], ["향", "마른 리넨"], ...legal],
  },
  {
    id: "mauve-palette",
    name: "그레이 모브 팔레트",
    category: "makeup",
    price: 42000,
    description: "매트 3색과 은은한 펄 1색을 담은 4구 아이섀도 팔레트입니다.",
    images: ["mauve-palette.webp"],
    rounds: [{ days: [6, 10, 14], limit: 2 }],
    memo: {
      image: "mauve-palette-memo.webp",
      title: "오트와 더스티 모브 두 색으로",
      text: "오트를 눈두덩 전체에 바르고 더스티 모브를 쌍꺼풀 라인에 덧발라요. 눈꼬리에는 쿨 토프, 속눈썹 가까이에는 딥 플럼을 써요.",
    },
    facts: [
      ["용량", "1.4g × 4색"],
      ["마무리", "매트 3색, 은은한 펄 1색"],
      ...legal,
    ],
    table: {
      title: "네 가지 색",
      columns: ["색", "사용 부위"],
      rows: [
        ["오트", "눈 전체"],
        ["더스티 모브", "쌍꺼풀 자리"],
        ["쿨 토프", "눈꼬리"],
        ["딥 플럼", "아이라인 대신"],
      ],
    },
  },
  {
    id: "brush-set",
    name: "페이스 브러시 3종",
    category: "tool",
    price: 48000,
    description:
      "파우더용, 블렌딩용, 납작한 섀도용 브러시를 한 자루씩 담았어요.",
    images: ["brush-set.webp"],
    rounds: [{ days: [12, 16, 20] }],
    memo: {
      image: "brush-set-memo.webp",
      title: "세척 후 말리는 시간",
      text: "인조모가 촘촘해서 완전히 마르기까지 하루쯤 걸릴 수 있어요. 다음에 쓸 날보다 하루 앞서 씻어 두면 편해요.",
    },
    facts: [
      ["구성", "파우더, 블렌딩, 플랫 섀도"],
      ["손잡이", "흰색 나무"],
      ["털", "인조모"],
    ],
  },
  {
    id: "toner-pad",
    name: "코튼 토너 패드",
    category: "skin",
    price: 22000,
    description: "토너를 적신 도톰한 순면 패드 60장 구성입니다.",
    images: ["toner-pad.webp"],
    rounds: [{ days: [-9, -5, -1] }],
    memo: {
      image: "toner-pad-memo.webp",
      title: "양 볼에 한 장씩",
      text: "피부를 닦는 대신 양 볼에 잠시 올려 두고 써도 좋아요. 한 장을 두 겹으로 갈라 얇게 쓸 수도 있어요.",
    },
    facts: [["수량", "60장"], ["패드", "순면"], ...legal],
  },
  {
    id: "face-mist",
    name: "프레시 페이스 미스트",
    category: "skin",
    price: 18000,
    description: "향이 거의 없고 입자가 고운 페이스 미스트입니다.",
    images: ["face-mist.webp"],
    rounds: [{ days: [-13, -9, -5] }],
    memo: {
      image: "face-mist-memo.webp",
      title: "메이크업 위에도 가볍게",
      text: "한 곳에 물방울이 맺히지 않도록 얼굴 전체에 고르게 분사해요.",
    },
    facts: [["용량", "80ml"], ["향", "거의 없음"], ...legal],
  },
  {
    id: "hair-essence",
    name: "실크 헤어 에센스",
    category: "body-hair",
    price: 26000,
    description: "타월로 물기를 걷어낸 뒤 모발 끝에 바르는 에센스입니다.",
    images: ["hair-essence.webp"],
    rounds: [{ days: [-17, -13, -9] }],
    memo: {
      image: "hair-essence-memo.webp",
      title: "단발이라면 한 번만 펌핑",
      text: "머리를 말리기 전에 손에 한 번 덜어 모발 끝에만 펴 발라요. 여러 번 덧바르면 무겁게 느껴질 수 있어요.",
    },
    facts: [["용량", "80ml"], ["사용 시점", "타월로 닦은 젖은 머리"], ...legal],
  },
  {
    id: "blush-stick",
    name: "멜팅 치크 스틱",
    category: "makeup",
    price: 21000,
    description:
      "브러시 없이 손끝으로 펴 바르는 뮤트 로즈 색상의 크림 치크입니다.",
    images: ["blush-stick.webp"],
    rounds: [{ days: [-21, -17, -13] }],
    memo: {
      image: "blush-stick-memo.webp",
      title: "쿠션 위에 덧바를 때",
      text: "볼에 스틱을 두 번 가볍게 찍고, 손가락으로 가장자리부터 톡톡 두드려 색을 펴요.",
    },
    facts: [["용량", "5g"], ["색", "뮤트 로즈"], ...legal],
  },
  {
    id: "satin-pouch",
    name: "새틴 세면 파우치",
    category: "tool",
    price: 29000,
    description:
      "입구가 넓고 세면대에 세워 쓰기 좋은 자두색 새틴 파우치입니다.",
    images: ["satin-pouch.webp"],
    rounds: [{ days: [-25, -21, -17] }, { days: [-58, -54, -50] }],
    memo: {
      image: "satin-pouch-memo.webp",
      title: "물기가 남은 세면도구를 넣을 때",
      text: "안감은 물기를 닦아 낼 수 있는 방수 원단이에요. 바닥 폭은 12cm로, 입구를 벌리면 안쪽 물건까지 한눈에 보여요.",
    },
    facts: [
      ["크기", "가로 22cm, 높이 18cm, 바닥 12cm"],
      ["겉감", "새틴"],
      ["안감", "방수 천"],
    ],
  },
];

/** `category` 나 `product` 하나를 고르면 그 화면으로 이어진다. `phone` 은 휴대폰에서 나오는 세로 사진이다. */
export const banners: {
  image: string;
  phone?: string;
  color: string;
  alt: string;
  title: string;
  text: string;
  category?: string;
  product?: string;
}[] = [
  {
    image: "cover-1.webp",
    phone: "cover-1-phone.webp",
    color: "#c9c3d3",
    alt: "모닝 워터 세럼을 든 모델",
    title: "아침에 두 방울",
    text: "모닝 워터 세럼",
    product: "water-serum",
  },
  {
    image: "cover-2.webp",
    phone: "cover-2-phone.webp",
    color: "#c9c3d3",
    alt: "세면대 앞에서 흰 수건을 든 모델",
    title: "마른 얼굴에 한 스푼",
    text: "셔벗 클렌징 밤",
    product: "cleansing-balm",
  },
  {
    image: "cover-3.webp",
    phone: "cover-3-phone.webp",
    color: "#c9c3d3",
    alt: "돌 선반 위의 자두색 새틴 파우치와 화장품",
    title: "보송한 립 세 가지 색",
    text: "소프트 블러 립",
    product: "blur-lip",
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "클렌징부터 보습까지",
    image: "ledge.webp",
    items: ["water-serum", "cleansing-balm", "wrap-cream", "toner-pad"],
  },
];

/** 소개 사진과 채널은 등록한 자료만 사용한다. */
export const creator = {
  name: "마고",
  headline: "마고의 뷰티 공구",
  text: "쿠션은 얼마나 얇게 발리는지, 립스틱은 어떤 색으로 마무리되는지. 마고에딧에서는 색상과 질감, 사용법을 함께 소개합니다.\n\n상품마다 마감 시간과 발송 예정일이 다릅니다. 공구 달력에서 날짜별로 일정을 비교할 수 있습니다.\n\n공동구매로 상품이 팔리면 판매 수수료를 받습니다. 제품이나 광고비를 따로 받은 경우 상품명 위에 광고라고 표시합니다.",
  image: "",
  second: "",
  links: [],
};

export const detailNotice = "";
