import type { ProductView } from "@/lib/commerce";
import { shopInfo } from "@/lib/shop-info";

/** 이 상품에 붙일 광고·공동구매 표시. 받는 대가가 없으면 null. */
export function disclosureOf(product: Pick<ProductView, "detail" | "rounds">) {
  const { label, text } = product.detail.disclosure;
  if (text) return { label: label || shopInfo.disclosureLabel, text };
  return product.rounds.length
    ? { label: shopInfo.disclosureLabel, text: shopInfo.disclosure }
    : null;
}
/** 상품 이름 바로 위에 놓는다. 이름보다 먼저 읽혀야 한다. */
export function Disclosure({
  product,
}: {
  product: Pick<ProductView, "detail" | "rounds">;
}) {
  const shown = disclosureOf(product);
  return shown ? (
    <p className="mg-disclosure">
      <b>{shown.label}</b> {shown.text}
    </p>
  ) : null;
}
