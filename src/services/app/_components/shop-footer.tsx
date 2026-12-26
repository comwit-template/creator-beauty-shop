import Link from "next/link";
import { shopInfo } from "@/lib/shop-info";
import { sampleShop } from "@/lib/shop-mode";

/** 가게 정보. 내용은 `src/lib/shop-info.ts` 에서 고친다. */
export function ShopFooter() {
  return (
    <footer className="shop-footer">
      <strong className="mg-serif">{shopInfo.name}</strong>
      <nav aria-label="하단 메뉴">
        <Link href="/products">이번 공구</Link>
        <Link href="/calendar">공구 달력</Link>
        <Link href="/products?when=past">지난 공구</Link>
        <Link href="/about">소개</Link>
      </nav>
      {!sampleShop && (
        <p>
          {shopInfo.company} · 대표 {shopInfo.owner} · 사업자등록번호{" "}
          {shopInfo.businessNumber} · 통신판매업 {shopInfo.mailOrderNumber}
          <br />
          {[shopInfo.address, shopInfo.hours, shopInfo.phone, shopInfo.email]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {sampleShop && (
        <p>견본 주문은 판매자에게 전송되지 않으며 결제와 배송은 없습니다.</p>
      )}
    </footer>
  );
}
