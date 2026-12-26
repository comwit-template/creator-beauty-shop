"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@comwit/ui/icons";
import { shortDay } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { shopInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import { storefrontText as text } from "@/lib/ui-text";

/** 넘기는 표지. 사진만 넘어가고 이름과 날짜는 제자리에 있다. */
export function Cover({
  banners,
  period,
}: {
  banners: StorefrontView["banners"];
  /** 이번 표지가 걸려 있는 기간. */
  period?: [from: string, to: string];
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, banners.length - 1));
  const banner = banners[current];
  function step(direction: number) {
    const el = rail.current;
    if (!el?.clientWidth) return;
    const next = (current + direction + banners.length) % banners.length;
    el.scrollTo({
      left: next * el.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section
      aria-label={text.banners}
      className="mg-cover"
      data-empty={!banners.length || undefined}
    >
      {banners.length > 0 && (
        <div
          className="shop-banners"
          ref={rail}
          onScroll={(event) => {
            const el = event.currentTarget;
            if (el.clientWidth)
              setIndex(Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
          }}
        >
          {banners.map(({ image, phoneImage, alt, href, color }, i) => (
            <Link
              key={image.url + i}
              href={href}
              className="shop-banner"
              style={{ background: color }}
            >
              <picture>
                {phoneImage && (
                  <source
                    media="(max-width: 767px)"
                    srcSet={phoneImage.url}
                    width={phoneImage.width}
                    height={phoneImage.height}
                  />
                )}
                <img
                  src={image.url}
                  width={image.width}
                  height={image.height}
                  alt={alt}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                />
              </picture>
            </Link>
          ))}
        </div>
      )}
      <div className="mg-masthead">
        <h1 aria-label={shopInfo.name}>
          {shopInfo.masthead.map((line) => (
            <span key={line} aria-hidden="true">
              {line}
            </span>
          ))}
        </h1>
        {period && (
          <p className="mg-period">
            <span className="mg-period-label">이번 공구 일정</span>
            {shortDay(period[0])}
            <span aria-label="부터"> — </span>
            {shortDay(period[1])}
          </p>
        )}
        <p className="mg-cover-disclosure">
          {shopInfo.disclosureLabel}
          <br />
          {shopInfo.disclosure}
        </p>
      </div>
      {banner && (
        <div className="mg-cover-line">
          {(banner.title || banner.text) && (
            <Link href={banner.href}>
              {banner.text && <b>{banner.title}</b>}
              {banner.text || banner.title}
            </Link>
          )}
          {banners.length > 1 && (
            <div className="mg-cover-steps">
              <Button
                variant="plain"
                size="none"
                aria-label={text.previousBanner}
                onClick={() => step(-1)}
              >
                <ChevronLeftIcon />
              </Button>
              <span aria-live="polite">
                {current + 1} / {banners.length}
              </span>
              <Button
                variant="plain"
                size="none"
                aria-label={text.nextBanner}
                onClick={() => step(1)}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
