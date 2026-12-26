"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMobile } from "@comwit/ui";
import { ShoppingBag, UserRound } from "lucide-react";
import { shopInfo } from "@/lib/shop-info";

// Non-tab desktop routes have no mobile back bar. Keep their navigation in the group.
export function DesktopShopNavigation() {
  const { isMobile, detected } = useMobile();
  return detected && !isMobile ? <StoreNavigation showMenu /> : null;
}

export function ShopHeader() {
  const { isMobile } = useMobile();
  return <StoreNavigation showMenu={!isMobile} />;
}

/** 홈에서는 표지가 이름을 크게 보여 주므로 머리글의 이름을 뺀다. */
function StoreNavigation({ showMenu }: { showMenu: boolean }) {
  const home = usePathname() === "/";
  return (
    <header className="shop-header" data-home={home || undefined}>
      {showMenu ? (
        <nav aria-label="쇼핑 메뉴">
          <Link href="/products">이번 공구</Link>
          <Link href="/calendar">공구 달력</Link>
          <Link href="/products?when=past">지난 공구</Link>
          <Link href="/about">소개</Link>
        </nav>
      ) : null}
      <Link href="/" className="shop-wordmark" hidden={home}>
        {shopInfo.name}
      </Link>
      <div className="mg-header-end">
        {showMenu ? (
          <>
            <Link href="/cart" aria-label="장바구니">
              <ShoppingBag />
            </Link>
            <Link href="/account" aria-label="내 계정">
              <UserRound />
            </Link>
          </>
        ) : (
          <Link href="/about">소개</Link>
        )}
      </div>
    </header>
  );
}
