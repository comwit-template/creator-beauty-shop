"use client";
import {
  canBuy,
  formatMoney,
  momentLabel,
  saleAt,
  saleLabel,
  shortDay,
  type CartView,
} from "@/lib/commerce";
import { commerceText } from "@/lib/ui-text";
import { useNow } from "@/services/app/_components/use-now";

/** 주문서의 상품과 배송비. 실제 주문서와 견본 주문서가 함께 쓴다. */
export function OrderLines({
  items,
  shippingFee,
  asOf,
}: Pick<CartView, "items" | "shippingFee" | "asOf">) {
  const now = useNow(asOf);
  // 가장 먼저 닫히는 상품의 마감까지 결제를 시작해야 한다. 서버도 같은 시각에 주문을 만료시킨다.
  const deadline = items
    .flatMap((line) => {
      const { state, round } = saleAt(line.rounds, now);
      return state === "open" && round ? [round.closesAt] : [];
    })
    .toSorted()[0];
  return (
    <>
      {items.map((line) => {
        const sale = saleAt(line.rounds, now);
        return (
          <div
            key={line.skuId}
            className="flex items-center justify-between gap-3 border-t border-border pt-4"
          >
            <span>
              {line.name}
              <small className="block text-muted-foreground">
                {line.optionLabel !== commerceText.defaultOption &&
                  `${line.optionLabel} · `}
                {line.quantity}개
                {sale.round &&
                  ` · ${canBuy(sale) ? `${shortDay(sale.round.shipsOn)} 보내요` : saleLabel(sale, now)}`}
              </small>
            </span>
            <b>{formatMoney(line.unitPrice * line.quantity)}</b>
          </div>
        );
      })}
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        배송비<b>{formatMoney(shippingFee)}</b>
      </div>
      {deadline && (
        <p className="text-body-sm text-soft-foreground">
          {momentLabel(deadline, now)} 마감 전에 결제해 주세요.
        </p>
      )}
    </>
  );
}
