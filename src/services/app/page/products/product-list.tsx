"use client";

import { saleAt } from "@/lib/commerce";
import { useCatalog } from "@/services/app/state/catalog";
import { storefrontText } from "@/lib/ui-text";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { Pager } from "@/lib/components/ui/pager";
import { ProductCard } from "@/services/app/_components/product-card";
import { useNow } from "@/services/app/_components/use-now";
import { NextRow } from "@/services/app/page/home/content";

// 이 목록이 받은 URL 조건을 사용한다. 상세로 전환하는 중에도 목록의 조건은 바뀌지 않는다.
export function ProductList({ params }: { params: URLSearchParams }) {
  const past = params.get("when") === "past";
  const categoryId = params.get("category") || undefined;
  const search = (params.get("search") ?? "").trim().slice(0, 120);
  const raw = Number(params.get("page"));
  const page = Number.isInteger(raw) && raw > 0 && raw <= 100_000 ? raw : 1;
  const catalog = useCatalog((state) => ({
    list: state.list.suspend({
      filter: {
        ...state.filter,
        categoryId,
        search,
        sale: past ? "past" : "week",
      },
      pageable: { page, limit: 20 },
    }),
    actions: state.actions,
  }));
  const list = catalog.list;
  const items = list.data.items;
  const now = useNow(items[0]?.asOf ?? 0);

  if (list.isError)
    return <p className="mt-8 text-body text-destructive">{list.error}</p>;
  if (items.length === 0)
    return <EmptyState className="mt-8" title={storefrontText.empty} />;
  const soon = past
    ? []
    : items.filter((item) => saleAt(item.rounds, now).state === "soon");
  const shown = items.filter((item) => !soon.includes(item));

  return (
    <>
      {shown.length > 0 && (
        <ul
          aria-busy={list.isFetching}
          className={
            past ? "shop-product-grid mg-past" : "shop-product-grid mg-three"
          }
        >
          {shown.map((product, index) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                number={past || page > 1 ? undefined : index + 1}
              />
            </li>
          ))}
        </ul>
      )}
      {soon.length > 0 && (
        <section className="mg-next mg-next-list">
          <h2>판매 예정</h2>
          <ul>
            {soon.map((product) => (
              <NextRow key={product.id} product={product} now={now} />
            ))}
          </ul>
        </section>
      )}
      <Pager
        className="mt-10"
        page={list.data.page}
        totalPages={list.data.totalPages}
        onChange={(page) =>
          catalog.actions.navigatePage(page, params.toString())
        }
      />
    </>
  );
}
