"use client";
import Link from "next/link";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { Skeleton } from "@/lib/components/ui/skeleton";
import { Alert } from "@/lib/components/ui/alert";
import {
  canBuy,
  formatMoney,
  saleAt,
  saleLabel,
  shortDay,
} from "@/lib/commerce";
import { commerceText } from "@/lib/ui-text";
import { Stepper } from "@/services/app/_components/stepper";
import { useNow } from "@/services/app/_components/use-now";
export default function Cart() {
  const me = useUser((s) => s.me.data);
  return (
    <AppScreen>
      <main className="shop-section mg-narrow">
        <h1 className="shop-page-title">장바구니</h1>
        {me ? (
          <CartItems userId={me.id} />
        ) : (
          <Button asChild>
            <Link href="/login">로그인하고 장바구니 보기</Link>
          </Button>
        )}
      </main>
    </AppScreen>
  );
}
function CartItems({ userId }: { userId: string }) {
  const state = useCart((s) => ({
    cart: s.cart.load(userId),
    error: s.error,
    busy: s.isSaving,
    actions: s.actions,
  }));
  const cart = state.cart.data;
  const now = useNow(cart?.asOf ?? 0);
  if (state.cart.isError)
    return (
      <Alert tone="destructive">
        장바구니를 불러오지 못했습니다.
        <Button onClick={() => void state.actions.refresh()}>다시 시도</Button>
      </Alert>
    );
  if (!cart)
    return (
      <div role="status" aria-label="장바구니를 불러오는 중">
        <Skeleton className="h-28 w-full" />
      </div>
    );
  // 화면을 열어 둔 사이 마감 시각이 지나면 바로 막는다.
  const ready = cart.items.every(
    (item) => item.purchasable && canBuy(saleAt(item.rounds, now)),
  );
  return (
    <>
      {state.error && <Alert tone="destructive">{state.error}</Alert>}
      {cart.items.length === 0 ? (
        <div className="shop-empty">
          <p>아직 담은 상품이 없어요.</p>
          <Button asChild size="lg">
            <Link href="/products">이번 공구 상품 보기</Link>
          </Button>
        </div>
      ) : (
        <>
          <ul className="shop-cart-list">
            {cart.items.map((item) => {
              const sale = saleAt(item.rounds, now);
              return (
                <li key={item.skuId}>
                  {item.image && (
                    <Link href={`/products/${item.productId}`}>
                      <img
                        src={item.image.thumb ?? item.image.url}
                        width={item.image.width}
                        height={item.image.height}
                        alt=""
                      />
                    </Link>
                  )}
                  <div>
                    <h2>
                      <Link href={`/products/${item.productId}`}>
                        {item.name}
                      </Link>
                    </h2>
                    {item.optionLabel !== commerceText.defaultOption && (
                      <p>{item.optionLabel}</p>
                    )}
                    <p>{item.priceLabel}</p>
                    {!canBuy(sale) ? (
                      <p className="mg-blocked">
                        {saleLabel(sale, now, "short")}. 장바구니에서 빼 주세요.
                      </p>
                    ) : !item.purchasable ? (
                      <p className="mg-blocked">
                        {!item.available
                          ? "품절입니다. 장바구니에서 빼 주세요."
                          : item.limit > 0
                            ? `${item.limit}개까지 주문할 수 있습니다.`
                            : "현재 주문할 수 없습니다. 장바구니에서 빼 주세요."}
                      </p>
                    ) : (
                      sale.round && (
                        <p>
                          {saleLabel(sale, now, "short")}
                          <br />
                          {shortDay(sale.round.shipsOn)} 발송 예정
                        </p>
                      )
                    )}
                  </div>
                  <Stepper
                    label={`${item.name} 수량`}
                    value={item.quantity}
                    max={item.limit}
                    disabled={state.busy}
                    onChange={(quantity) =>
                      void state.actions.setQuantity(item.skuId, quantity)
                    }
                  />
                  <Button
                    variant="ghost"
                    aria-label={`${item.name} 빼기`}
                    disabled={state.busy}
                    onClick={() =>
                      void state.actions.setQuantity(item.skuId, 0)
                    }
                  >
                    빼기
                  </Button>
                </li>
              );
            })}
          </ul>
          <div className="mg-totals">
            <div>
              <span>상품</span>
              <span>{formatMoney(cart.subtotal)}</span>
            </div>
            <div>
              <span>배송비</span>
              <span>
                {cart.shippingFee ? formatMoney(cart.shippingFee) : "무료"}
              </span>
            </div>
            <div data-total>
              <span>합계</span>
              <strong>{cart.totalLabel}</strong>
            </div>
            {state.busy || !ready ? (
              <Button size="lg" disabled>
                주문서 보기
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link href="/checkout">주문서 보기</Link>
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}
