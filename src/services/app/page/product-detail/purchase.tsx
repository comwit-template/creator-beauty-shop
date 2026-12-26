"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  canBuy as canBuyNow,
  saleAt,
  saleLabel,
  type ProductView,
  type SkuView,
} from "@/lib/commerce";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { AlertButton } from "@/services/app/_components/alert-button";
import { Stepper } from "@/services/app/_components/stepper";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";
const swatchColor = (product: ProductView, sku: SkuView) =>
  product.detail.swatches.find(
    ({ value, color }) =>
      color && sku.options.some((option) => option.value === value),
  )?.color;
export function Purchase({
  product,
  now,
  mobile,
  onSelect,
}: {
  product: ProductView;
  now: number;
  mobile: boolean;
  onSelect?(sku: SkuView): void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const only = product.skus.length === 1 ? product.skus[0] : undefined;
  const [skuId, setSkuId] = useState(only?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  const sale = saleAt(product.rounds, now);
  const sku = product.skus.find((item) => item.id === skuId);
  const inStock = product.skus.some(
    (item) => item.active && item.available > 0,
  );
  const max = sku
    ? Math.min(99, sku.available, sale.round?.customerLimit ?? 99)
    : 1;
  const blocked =
    !sku || !sku.active || cart.busy || quantity < 1 || quantity > max;
  const optionName = product.skus[0]?.options[0]?.name || "옵션";
  const samePrice = new Set(product.skus.map((item) => item.price)).size === 1;

  // 열기 전, 마감, 수량 마감에는 담는 단추 대신 다음에 열 때 알림을 받는다.
  if (!canBuyNow(sale))
    return mobile ? (
      <div className="shop-buy-bar">
        <span>{saleLabel(sale, now, "short")}</span>
        <AlertButton product={product} variant="default" />
      </div>
    ) : (
      <div className="shop-options">
        <AlertButton product={product} variant="default" />
      </div>
    );

  async function submit(buy: boolean) {
    if (blocked) return;
    if (await cart.actions.add(sku!.id, quantity)) {
      setAdded(true);
      setOpen(false);
      if (buy) router.push("/cart");
    }
  }
  const options = (
    <div className="shop-options">
      {!only && (
        <fieldset disabled={cart.busy}>
          <legend>{optionName}</legend>
          <div className="mg-options">
            {product.skus.map((item) => {
              const soldOut = !item.active || item.available < 1;
              const color = swatchColor(product, item);
              return (
                <Button
                  key={item.id}
                  variant="plain"
                  size="none"
                  aria-pressed={skuId === item.id}
                  disabled={soldOut}
                  onClick={() => {
                    setSkuId(item.id);
                    setQuantity(1);
                    setAdded(false);
                    onSelect?.(item);
                  }}
                >
                  {color && (
                    <span
                      aria-hidden="true"
                      className="mg-swatch"
                      style={{ background: color }}
                    />
                  )}
                  {item.optionLabel || item.code}
                  {!samePrice && ` · ${item.priceLabel}`}
                  {soldOut && " · 품절"}
                </Button>
              );
            })}
          </div>
        </fieldset>
      )}
      <Stepper
        label="수량"
        value={quantity}
        max={max}
        disabled={!sku || cart.busy}
        onChange={setQuantity}
      />
      {cart.error && <Alert tone="destructive">{cart.error}</Alert>}
      {added && (
        <p role="status" className="mg-added">
          장바구니에 담았어요. <Link href="/cart">장바구니 보기</Link>
        </p>
      )}
      {!me ? (
        <Button asChild size="lg">
          <Link href="/login">로그인하고 담기</Link>
        </Button>
      ) : (
        <div className="shop-purchase-actions">
          <Button
            variant="outline"
            size="lg"
            disabled={blocked}
            onClick={() => void submit(false)}
          >
            담기
          </Button>
          <Button
            size="lg"
            disabled={blocked}
            onClick={() => void submit(true)}
          >
            {!inStock
              ? "품절"
              : sku
                ? "담고 장바구니 보기"
                : optionName + " 선택"}
          </Button>
        </div>
      )}
    </div>
  );
  return mobile ? (
    <>
      <div className="shop-buy-bar">
        <span>
          {added ? (
            <Link href="/cart" role="status">
              담았어요. 장바구니 보기
            </Link>
          ) : (
            saleLabel(sale, now, "short") || product.priceLabel
          )}
        </span>
        <Button size="lg" disabled={!inStock} onClick={() => setOpen(true)}>
          {!inStock ? "품절" : only ? "수량 선택" : optionName + " 선택"}
        </Button>
      </div>
      <BottomSheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          <BottomSheetHeader>
            <BottomSheetTitle>{product.name}</BottomSheetTitle>
          </BottomSheetHeader>
          <div className="min-h-0 overflow-y-auto px-5 pb-6">{options}</div>
        </BottomSheetContent>
      </BottomSheet>
    </>
  ) : (
    options
  );
}
