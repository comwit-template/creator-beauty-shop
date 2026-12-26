import {
  compareSale,
  formatMoney,
  formatOptions,
  formatPriceRange,
  inSaleFilter,
  type CategoryView,
  type ProductView,
  type RoundView,
  type SkuOption,
} from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { addDays, fromKst, kstDay } from "@/lib/kst";
import { shopInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import type { CatalogAPI } from "@/services/app/api/catalog";
import type { StorefrontAPI } from "@/services/app/api/storefront";
import {
  banners,
  categories as groups,
  creator,
  detailNotice,
  items,
  pictureSizes,
  sections,
  type SampleItem,
} from "./items";

const STOCK = 20;
const OPENS = "10:00";
const CLOSES = "23:59";
const address = (file: string) => `/sample/${file}`;
function picture(file: string): ImageAsset {
  const [width, height] = pictureSizes[file] ?? [960, 1200];
  return { url: address(file), width, height };
}

const categories: CategoryView[] = groups.map(({ id, name, image }) => ({
  id,
  slug: id,
  name,
  image: picture(image),
}));

/** 옵션마다 값을 모두 곱한다. 옵션이 없으면 빈 조합 하나다. */
const combine = (options: SampleItem["options"] = []) =>
  options.reduce<SkuOption[][]>(
    (rows, { name, values }) =>
      rows.flatMap((row) => values.map((value) => [...row, { name, value }])),
    [[]],
  );

/** 견본 일정을 `now` 가 속한 한국 날짜에 맞춰 실제 날짜로 바꾼다. */
function roundsAt(item: SampleItem, now: number): RoundView[] {
  const today = kstDay(new Date(now));
  return (item.rounds ?? [])
    .map((round, index) => {
      const [opens, closes, ships] =
        "at" in round
          ? round.at
          : ([
              `${addDays(today, round.days[0])} ${OPENS}`,
              `${addDays(today, round.days[1])} ${CLOSES}`,
              addDays(today, round.days[2]),
            ] as const);
      const instant = (value: string) => {
        const [day, clock] = value.split(" ");
        return fromKst(day, clock).toISOString();
      };
      return {
        id: `${item.id}-round-${index + 1}`,
        opensAt: instant(opens),
        closesAt: instant(closes),
        shipsOn: ships,
        customerLimit: round.limit ?? null,
        totalLimit: ("total" in round && round.total) || null,
        soldOut: false,
      };
    })
    .toSorted((a, b) => a.opensAt.localeCompare(b.opensAt));
}

function productsAt(now: number): ProductView[] {
  return items.map((item) => {
    const skus = combine(item.options).map((options, index) => {
      const key = options.map((option) => option.value).join("/");
      const available = item.soldOut?.includes(key) ? 0 : STOCK;
      return {
        id: `${item.id}-${index + 1}`,
        code: `${item.id}-${index + 1}`,
        options,
        optionLabel: formatOptions(options),
        price: item.price,
        priceLabel: formatMoney(item.price),
        onHand: available,
        reserved: 0,
        available,
        active: true,
      };
    });
    return {
      id: item.id,
      slug: item.id,
      name: item.name,
      description: item.description,
      categoryId: item.category,
      status: "active",
      statusLabel: "판매 중",
      images: item.images.map(picture),
      detail: {
        disclosure: item.disclosure ?? { label: "", text: "" },
        memo: {
          title: item.memo?.title ?? "",
          text: item.memo?.text ?? "",
          ...(item.memo?.image ? { image: picture(item.memo.image) } : {}),
        },
        scenes: (item.scenes ?? []).map((scene) => ({
          ...scene,
          image: picture(scene.image),
        })),
        swatches: (item.swatches ?? []).map(({ image, ...swatch }) => ({
          ...swatch,
          ...(image ? { image: address(image) } : {}),
        })),
        facts: (item.facts ?? []).map(([name, value]) => ({ name, value })),
        table: item.table ?? { title: "", columns: [], rows: [] },
        notice: detailNotice,
      },
      skus,
      rounds: roundsAt(item, now),
      asOf: now,
      priceLabel: formatPriceRange(skus.map((sku) => sku.price)),
      createdLabel: "",
    };
  });
}

const onSale = (products: ProductView[], sale: "week" | "past", now: number) =>
  products
    .filter((product) => inSaleFilter(product.rounds, now, sale))
    .toSorted((a, b) => compareSale(a.rounds, b.rounds, now));

function homeAt(now: number): StorefrontView {
  const products = productsAt(now);
  return {
    name: shopInfo.name,
    categories,
    banners: banners.map((banner) => ({
      image: picture(banner.image),
      ...(banner.phone ? { phoneImage: picture(banner.phone) } : {}),
      alt: banner.alt,
      title: banner.title,
      text: banner.text,
      color: banner.color,
      href: banner.category
        ? `/products?category=${banner.category}`
        : banner.product
          ? `/products/${banner.product}`
          : "/products",
      enabled: true,
    })),
    collections: sections.map(({ title, image, items }) => ({
      title,
      ...(image ? { image: picture(image) } : {}),
      products: items.flatMap(
        (id) => products.find((product) => product.id === id) ?? [],
      ),
    })),
    creator: {
      ...creator,
      image: creator.image ? picture(creator.image) : undefined,
      second: creator.second ? picture(creator.second) : undefined,
    },
    week: onSale(products, "week", now).slice(0, 12),
    past: onSale(products, "past", now).slice(0, 12),
    asOf: now,
  };
}

/**
 * 화면, 테스트, 스토리, `pnpm seed:catalog` 가 함께 쓰는 견본 내용.
 * 공구 일정이 오늘을 기준으로 움직이므로 읽을 때마다 새로 만든다. 모듈에 담아 두면 서버가 켜진 날에 멈춘다.
 */
export const sampleData = {
  categories,
  get products() {
    return productsAt(Date.now());
  },
  get home() {
    return homeAt(Date.now());
  },
};

export const sampleStorefront: StorefrontAPI = {
  find: async () => structuredClone(sampleData.home),
};

const compact = (text: string) =>
  text.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();

export const sampleCatalog: CatalogAPI = {
  find: async (id) =>
    sampleData.products.find((product) => product.id === id) ?? null,
  categories: async () => structuredClone(categories),
  async calendar({ from, to }) {
    const [start, end] = [
      fromKst(from).getTime(),
      fromKst(addDays(to, 1)).getTime(),
    ];
    return sampleData.products
      .flatMap((product) =>
        product.rounds.map((round) => ({
          productId: product.id,
          name: product.name,
          image: product.images[0] ?? null,
          round,
        })),
      )
      .filter(
        ({ round }) =>
          Date.parse(round.closesAt) > start && Date.parse(round.opensAt) < end,
      )
      .toSorted(
        (a, b) =>
          a.round.opensAt.localeCompare(b.round.opensAt) ||
          (a.name < b.name ? -1 : 1),
      );
  },
  async findAll(filter, { page, limit }) {
    const search = compact(filter.search);
    const now = Date.now();
    const all = productsAt(now);
    const found = (filter.sale ? onSale(all, filter.sale, now) : all).filter(
      (product) =>
        (!filter.categoryId || product.categoryId === filter.categoryId) &&
        compact(product.name).includes(search),
    );
    return {
      items: found.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: found.length,
      totalPages: Math.ceil(found.length / limit),
    };
  },
};
