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
  ["전성분", "판매자가 확인해 적는 자리예요."],
  ["기능성 여부", "심사나 보고를 마친 상품이면 적어 주세요."],
  ["사용기한", "받는 날 기준으로 적어 주세요."],
  ["제조·책임판매업자", "판매자가 확인해 적는 자리예요."],
];

export const items: SampleItem[] = [
  {
    id: "water-serum",
    name: "모닝 워터 세럼",
    category: "skin",
    price: 32000,
    description: "물처럼 흐르는 가벼운 세럼이에요. 세수하고 가장 먼저 발라요.",
    images: ["water-serum.webp", "water-serum-texture.webp"],
    rounds: [{ days: [-1, 3, 7] }, { days: [-31, -27, -23] }],
    memo: {
      image: "water-serum-memo.webp",
      title: "아침에 손이 먼저 가는 병",
      text: "아침에는 여러 겹 바를 시간이 없어요. 세수하고 물기가 조금 남았을 때 두 방울이면 끝나서 이 병부터 집게 되더라고요.\n\n끈적이지 않아서 바로 쿠션을 올려도 밀리지 않았어요. 향은 거의 없는 편이에요. 향이 있는 세럼을 좋아하면 심심할 수 있어요.",
    },
    facts: [
      ["용량", "30ml"],
      ["제형", "물처럼 묽은 세럼"],
      ["쓰는 때", "세안 뒤 첫 단계, 아침과 저녁"],
      ...legal,
    ],
  },
  {
    id: "veil-cushion",
    name: "베일 쿠션",
    category: "makeup",
    price: 36000,
    description:
      "얇게 두 번 두드리면 끝나는 쿠션이에요. 본품에 리필 하나가 들어 있어요.",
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
      title: "점까지 가리지 않아서 골랐어요",
      text: "저는 눈 밑에 점이 있어요. 이걸 다 덮는 쿠션은 오후에 꼭 두꺼워 보이더라고요. 이건 얇게 발리고 점은 그대로 비쳐요.\n\n잡티를 완전히 가리고 싶은 분께는 맞지 않아요. 저는 21호를 써요.",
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
        ["21 아이보리", "보통 밝기, 마고가 쓰는 색"],
        ["23 샌드", "차분하고 노란 기가 있는 피부"],
      ],
    },
  },
  {
    id: "blur-lip",
    name: "소프트 블러 립",
    category: "makeup",
    price: 24000,
    description: "입술 선이 부드럽게 풀리는 보송한 립스틱이에요.",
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
      title: "거울 없이 발라도 되는 색",
      text: "말린 자두색은 지하철에서도 손으로 문지르면 자연스럽게 번져요. 이번 표지에서도 이 색을 발랐어요.\n\n입술이 많이 튼 날에는 각질이 보일 수 있어요. 그럴 때는 립밤을 바르고 조금 기다렸다 써요.",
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
    description: "손바닥에서 녹는 셔벗 같은 클렌징 밤이에요.",
    images: ["cleansing-balm.webp", "cleansing-balm-texture.webp"],
    rounds: [{ days: [-3, 0, 4], limit: 3 }],
    memo: {
      image: "cleansing-balm-memo.webp",
      title: "늦게 들어온 날에도 씻게 되는 밤",
      text: "피곤하면 화장을 지우는 게 제일 귀찮잖아요. 이건 한 숟갈 떠서 마른 얼굴에 문지르기만 하면 돼요.\n\n물로 헹구면 미끈거림이 거의 남지 않았어요. 저는 그 뒤에 약한 폼으로 한 번 더 씻어요.",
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
    description: "자기 전에 얼굴을 덮는 도톰한 크림이에요.",
    images: ["wrap-cream.webp", "wrap-cream-texture.webp"],
    rounds: [{ days: [-1, 5, 9] }, { days: [-38, -34, -30] }],
    memo: {
      image: "wrap-cream-memo.webp",
      title: "난방을 켠 방에서 쓰는 크림",
      text: "겨울에 난방을 켜고 자면 아침에 볼이 당기더라고요. 이 크림은 한 번에 많이 펴 발라도 베개에 묻어나지 않는 두께예요.\n\n여름에는 무거워서 저는 볼에만 발랐어요.",
    },
    facts: [
      ["용량", "50ml"],
      ["제형", "도톰한 크림"],
      ["쓰는 때", "저녁 마지막 단계"],
      ...legal,
    ],
  },
  {
    id: "hand-cream",
    name: "글러브 핸드크림",
    category: "body-hair",
    price: 16000,
    description: "바르고 바로 휴대폰을 만져도 괜찮은 핸드크림이에요.",
    images: ["hand-cream.webp", "hand-cream-texture.webp"],
    rounds: [{ days: [-2, 2, 6], limit: 5 }],
    disclosure: {
      label: "광고",
      text: "제품과 광고비를 받고 소개해요. 광고 상품을 표시하는 견본이에요.",
    },
    memo: {
      image: "hand-cream-memo.webp",
      title: "촬영 가방에 넣어 둔 튜브",
      text: "제품을 만지는 날에는 손을 열 번도 넘게 씻어요. 그래서 번들거리지 않는 핸드크림만 들고 다녀요.\n\n알루미늄 튜브라 끝까지 짜서 쓰기 좋아요. 대신 가방에서 잘 구겨져요.",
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
    description: "샤워하고 물기가 있을 때 바르는 가벼운 바디 오일이에요.",
    images: ["body-oil.webp"],
    rounds: [{ days: [2, 6, 10] }],
    memo: {
      image: "body-oil-memo.webp",
      title: "수건으로 닦기 전에 두 번 펌핑",
      text: "오일은 끈적일 것 같아서 오래 안 썼어요. 물기가 있을 때 바르면 바로 옷을 입어도 괜찮더라고요.\n\n이름처럼 마른 린넨 냄새가 옅게 나요.",
    },
    facts: [["용량", "150ml"], ["향", "마른 린넨"], ...legal],
  },
  {
    id: "mauve-palette",
    name: "그레이 모브 팔레트",
    category: "makeup",
    price: 42000,
    description: "네 가지 색으로 눈매를 정리하는 작은 팔레트예요.",
    images: ["mauve-palette.webp"],
    rounds: [{ days: [6, 10, 14], limit: 2 }],
    memo: {
      image: "mauve-palette-memo.webp",
      title: "네 칸을 다 쓰는 팔레트",
      text: "큰 팔레트는 늘 두세 칸만 닳아요. 이건 네 칸을 골고루 쓰게 돼요.\n\n오트색을 눈 전체에 깔고, 모브색을 쌍꺼풀 자리에 얹으면 제 매일 화장이에요.",
    },
    facts: [
      ["용량", "1.4g × 4색"],
      ["마무리", "매트 3색, 은은한 펄 1색"],
      ...legal,
    ],
    table: {
      title: "네 가지 색",
      columns: ["색", "쓰는 자리"],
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
    description: "파우더, 블렌딩, 납작한 섀도 브러시 세 자루예요.",
    images: ["brush-set.webp"],
    rounds: [{ days: [12, 16, 20] }],
    memo: {
      image: "brush-set-memo.webp",
      title: "빨기 쉬워서 남은 세 자루",
      text: "브러시는 많을수록 안 빨게 돼요. 저는 이 세 자루만 남기고 일요일마다 씻어요.\n\n털이 빽빽해서 마르는 데 하루쯤 걸려요. 전날 저녁에 씻어 두면 편해요.",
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
    description: "도톰한 순면 패드에 토너를 적신 데일리 패드예요.",
    images: ["toner-pad.webp"],
    rounds: [{ days: [-9, -5, -1] }],
    memo: {
      image: "toner-pad-memo.webp",
      title: "닦기보다 올려 두는 패드",
      text: "양 볼에 한 장씩 올려 두고 그동안 머리를 말려요. 3분이면 충분했어요.\n\n패드가 도톰해서 반으로 갈라 써도 돼요.",
    },
    facts: [["수량", "60장"], ["패드", "순면"], ...legal],
  },
  {
    id: "face-mist",
    name: "프레시 페이스 미스트",
    category: "skin",
    price: 18000,
    description: "안개처럼 곱게 나오는 미스트예요.",
    images: ["face-mist.webp"],
    rounds: [{ days: [-13, -9, -5] }],
    memo: {
      image: "face-mist-memo.webp",
      title: "물방울이 맺히지 않는 분사",
      text: "미스트는 분사가 전부라고 생각해요. 이건 얼굴에 물방울이 맺히지 않아서 화장 위에 써도 괜찮았어요.",
    },
    facts: [["용량", "80ml"], ["향", "거의 없음"], ...legal],
  },
  {
    id: "hair-essence",
    name: "실크 헤어 에센스",
    category: "body-hair",
    price: 26000,
    description: "머리끝에만 바르는 가벼운 헤어 에센스예요.",
    images: ["hair-essence.webp"],
    rounds: [{ days: [-17, -13, -9] }],
    memo: {
      image: "hair-essence-memo.webp",
      title: "단발은 끝이 전부라서",
      text: "단발은 끝이 뻗치면 하루가 신경 쓰여요. 말리기 전에 한 번 펌핑해서 끝에만 발라요.\n\n두 번 짜면 무거워져요. 한 번이면 됩니다.",
    },
    facts: [["용량", "80ml"], ["쓰는 때", "타월로 닦은 젖은 머리"], ...legal],
  },
  {
    id: "blush-stick",
    name: "멜팅 치크 스틱",
    category: "makeup",
    price: 21000,
    description: "손끝으로 톡톡 두드려 바르는 크림 치크예요.",
    images: ["blush-stick.webp"],
    rounds: [{ days: [-21, -17, -13] }],
    memo: {
      image: "blush-stick-memo.webp",
      title: "브러시 없이 끝나는 볼",
      text: "볼에 두 번 찍고 손가락으로 두드리면 끝나요. 쿠션 위에 발라도 벗겨지지 않아서 여행 갈 때 챙겨요.",
    },
    facts: [["용량", "5g"], ["색", "뮤트 로즈"], ...legal],
  },
  {
    id: "satin-pouch",
    name: "새틴 세면 파우치",
    category: "tool",
    price: 29000,
    description: "세면대에 세워 둘 수 있는 자두색 새틴 파우치예요.",
    images: ["satin-pouch.webp"],
    rounds: [{ days: [-25, -21, -17] }, { days: [-58, -54, -50] }],
    memo: {
      image: "satin-pouch-memo.webp",
      title: "펼치지 않아도 다 보여요",
      text: "입구가 넓게 벌어져서 물건을 꺼내려고 뒤지지 않아도 돼요. 안쪽은 물기를 닦아 낼 수 있는 천이에요.",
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
    alt: "흰 셔츠를 입고 세럼 병을 볼 옆에 든 마고",
    title: "아침에 두 방울",
    text: "모닝 워터 세럼",
    product: "water-serum",
  },
  {
    image: "cover-2.webp",
    phone: "cover-2-phone.webp",
    color: "#c9c3d3",
    alt: "세면대 앞에서 흰 수건을 든 마고",
    title: "씻는 시간을 아껴요",
    text: "셔벗 클렌징 밤",
    product: "cleansing-balm",
  },
  {
    image: "cover-3.webp",
    phone: "cover-3-phone.webp",
    color: "#c9c3d3",
    alt: "돌 선반 위의 자두색 새틴 파우치와 화장품",
    title: "겨울 파우치 속",
    text: "소프트 블러 립",
    product: "blur-lip",
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "세면대 위에 늘 두는 것",
    image: "ledge.webp",
    items: ["water-serum", "cleansing-balm", "wrap-cream", "toner-pad"],
  },
];

/** 크리에이터 소개. 실제 사람이 아니다. */
export const creator = {
  name: "마고",
  headline: "다 쓴 것만 열어요.",
  text: "화장품을 좋아해서 매달 여러 개를 써요. 그런데 바닥을 보는 건 몇 개 안 되더라고요. 끝까지 쓴 것만 여기서 며칠 동안 열어요.\n\n고를 때 보는 건 세 가지예요. 매일 손이 가는지, 아쉬운 점을 적을 수 있는지, 다시 사고 싶은지.\n\n공동구매가 팔리면 저는 판매 수수료를 받아요. 제품이나 광고비를 따로 받은 상품에는 이름 위에 '광고'라고 적어요.",
  image: "creator.webp",
  second: "cover-2-phone.webp",
  links: [
    { label: "Instagram", url: "https://www.instagram.com/" },
    { label: "YouTube", url: "https://www.youtube.com/" },
  ],
};

export const detailNotice =
  "견본 상품과 메모예요. 사진, 가격, 재고, 전성분을 실제 상품으로 바꿔 주세요.";
