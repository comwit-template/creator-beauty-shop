import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { ProductView } from "@/lib/commerce";
import type { StorefrontView } from "@/lib/storefront";
import { sampleData } from "@/lib/sample-shop";

const state = vi.hoisted(() => ({ home: null as unknown }));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: (select: (state: unknown) => unknown) =>
    select({
      home: { suspend: () => ({ data: state.home }) },
      calendar: { load: () => ({ data: [] }) },
    }),
}));
vi.mock("@/services/app/state/user", () => ({ useUser: () => null }));
vi.mock("@/services/app/state/alerts", () => ({
  useAlerts: () => ({ mine: [], busy: false, actions: {} }),
}));
import { HomeContent } from "@/services/app/page/home/content";
import { shopInfo } from "@/lib/shop-info";

const empty = (): StorefrontView => ({
  name: "Shop",
  banners: [],
  collections: [],
  categories: [],
  creator: null,
  week: [],
  past: [],
  asOf: Date.now(),
});
const render = () => renderToStaticMarkup(createElement(HomeContent));
const names = (html: string, list: ProductView[]) =>
  list.map((product) => html.indexOf(`mg-card-name">${product.name}`));
beforeEach(() => {
  state.home = empty();
});

it("표지 다음에 열린 상품이 먼저 닫히는 순서로 이어지고, 표시가 상품보다 먼저 나온다", () => {
  const { week, past } = sampleData.home;
  state.home = {
    ...empty(),
    week,
    past,
    banners: [
      {
        image: { url: "/test-banner.webp", width: 1200, height: 600 },
        alt: "Registered banner",
        href: "/products",
        enabled: true,
      },
    ],
  };
  const html = render();
  const positions = names(html, week.slice(0, 6));
  expect(positions).toEqual(positions.toSorted((a, b) => a - b));
  expect(html.indexOf('alt="Registered banner"')).toBeGreaterThan(0);
  expect(html.indexOf('alt="Registered banner"')).toBeLessThan(positions[0]);
  expect(html.indexOf(shopInfo.disclosure)).toBeLessThan(positions[0]);
  expect(html).toContain('href="/products"');
});

it("등록한 것이 없으면 빈 사진과 임의의 공구 일정을 표시하지 않는다", () => {
  const html = render();
  expect(html).toContain("mg-masthead");
  expect(html).not.toContain("shop-banners");
  expect(html).not.toContain("이번 공구 일정");
  expect(html).not.toContain("<img");
  expect(html).not.toContain("mg-picks");
});

it("열린 상품이 없는 주에는 다음에 여는 상품을 표지 아래에 둔다", () => {
  const soon = sampleData.home.week.filter(
    (product) => Date.parse(product.rounds.at(-1)!.opensAt) > Date.now(),
  );
  state.home = { ...empty(), week: soon };
  expect(render()).toContain('aria-label="판매 예정 상품"');
});
