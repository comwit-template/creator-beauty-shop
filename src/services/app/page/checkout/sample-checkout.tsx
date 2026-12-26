"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/services/app/state/cart";
import { useCheckout } from "@/services/app/state/checkout";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { canBuy, saleAt } from "@/lib/commerce";
import { useNow } from "@/services/app/_components/use-now";
import { OrderLines } from "./order-lines";

/** 견본 상점의 주문서. 배송지와 결제를 묻지 않고 이 브라우저에만 주문을 남긴다. */
export function SampleCheckout() {
  const router = useRouter();
  const shopper = useUser((s) => s.me.data);
  const { cart, cartActions } = useCart((s) => ({
    cart: shopper ? s.cart.load(shopper.id) : s.cart,
    cartActions: s.actions,
  }));
  const { actions, pending } = useCheckout((s) => ({
    actions: s.actions,
    pending: s.isSaving,
  }));
  const now = useNow(cart.data?.asOf ?? 0);
  if (!cart.data) return null;
  if (!cart.data.items.length)
    return (
      <div className="shop-section mg-order space-y-5">
        <Link href="/cart">장바구니로 돌아가기</Link>
      </div>
    );
  const unavailable = cart.data.items.some(
    (line) => !line.purchasable || !canBuy(saleAt(line.rounds, now)),
  );
  return (
    <section className="shop-section mg-order space-y-5">
      <h1 className="shop-page-title">견본 주문서</h1>
      <OrderLines
        items={cart.data.items}
        shippingFee={cart.data.shippingFee}
        asOf={cart.data.asOf}
      />
      <p className="bg-muted p-4 text-body-sm">
        주문은 이 브라우저에만 저장합니다. 판매자에게 전송하지 않으며 실제
        결제와 배송은 없습니다.
      </p>
      {unavailable && (
        <Link className="block underline" href="/cart">
          주문할 수 없는 상품을 장바구니에서 확인해 주세요.
        </Link>
      )}
      <Button
        className="w-full"
        size="lg"
        disabled={pending || unavailable}
        onClick={async () => {
          const id = await actions.placeSample();
          if (!id) return;
          router.replace("/account/orders/" + id);
          await cartActions.refresh();
        }}
      >
        {cart.data.totalLabel} 견본 주문하기
      </Button>
    </section>
  );
}
