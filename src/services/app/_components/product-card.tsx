"use client";

import Link from "next/link";
import { saleAt, saleLabel, type ProductView } from "@/lib/commerce";
import { Skeleton } from "@/lib/components/ui/skeleton";
import { disclosureOf } from "./disclosure";
import { useNow } from "./use-now";

/** 상품 카드(목록·홈 공용). 상태 한 줄은 공구 일정과 지금 시각에서 나온다. 번호를 주면 사진 위에 놓인다. */
export function ProductCard({
  product,
  number,
}: {
  product: ProductView;
  number?: number;
}) {
  const image = product.images[0];
  const now = useNow(product.asOf);
  const sale = saleAt(product.rounds, now);
  const label =
    (sale.state === "open" || sale.state === "always") &&
    !product.skus.some((sku) => sku.active && sku.available > 0)
      ? "품절"
      : saleLabel(sale, now, "short");
  const disclosed = disclosureOf(product);
  return (
    <Link
      href={`/products/${product.id}`}
      className="mg-card"
      data-state={sale.state}
    >
      <span className="mg-card-photo">
        {image ? (
          <img
            src={image.thumb ?? image.url}
            width={image.width}
            height={image.height}
            alt=""
            loading="lazy"
            decoding="async"
          />
        ) : null}
        {number ? <i className="mg-number">{number}</i> : null}
      </span>
      {disclosed && <small className="mg-card-label">{disclosed.label}</small>}
      <span className="mg-card-name">{product.name}</span>
      <span className="mg-card-price">{product.priceLabel}</span>
      {label && <span className="mg-card-when">{label}</span>}
    </Link>
  );
}

/** ProductCard 와 같은 자리·크기의 뼈대. 목록·홈 Suspense fallback 이 쓴다. */
export function ProductCardBones() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-[4/5] w-full" />
      <Skeleton className="mt-4 h-4 w-12" />
      <Skeleton className="mt-2 h-5 w-3/4" />
      <Skeleton className="mt-2 h-5 w-20" />
    </div>
  );
}
