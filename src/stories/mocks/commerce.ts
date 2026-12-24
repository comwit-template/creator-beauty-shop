import {
  compareSale,
  formatMoney,
  inSaleFilter,
  type CartView,
  type SaleFilter,
} from "@/lib/commerce";
import type { MockData } from "./data";

/** 실제 목록과 같은 기준과 순서로 이번 주와 지난 공구를 나눈다. */
export const onSale = (db: MockData, filter: SaleFilter, now = Date.now()) =>
  db.products
    .filter(
      (product) =>
        product.status === "active" &&
        inSaleFilter(product.rounds, now, filter),
    )
    .toSorted((a, b) => compareSale(a.rounds, b.rounds, now));

export function cartView(db: MockData, quantities = db.cart): CartView {
  const items: CartView["items"] = [];
  for (const product of db.products) {
    for (const sku of product.skus) {
      const quantity = quantities[sku.id] ?? 0;
      if (quantity > 0)
        items.push({
          skuId: sku.id,
          productId: product.id,
          image: product.images[0] ?? null,
          name: product.name,
          optionLabel: sku.optionLabel,
          quantity,
          available: sku.available,
          unitPrice: sku.price,
          priceLabel: sku.priceLabel,
          purchasable:
            product.status === "active" &&
            sku.active &&
            sku.available >= quantity,
          rounds: product.rounds,
          limit: Math.min(99, sku.available),
        });
    }
  }
  const subtotal = items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  );
  const shippingFee =
    !items.length || subtotal >= db.settings.freeShippingThreshold
      ? 0
      : db.settings.shippingFee;
  return {
    items,
    asOf: Date.now(),
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    totalLabel: formatMoney(subtotal + shippingFee),
  };
}
