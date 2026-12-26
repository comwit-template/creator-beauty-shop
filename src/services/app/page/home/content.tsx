"use client";
import Link from "next/link";
import { ArrowRightIcon } from "@comwit/ui/icons";
import {
  canBuy,
  momentLabel,
  saleAt,
  shortDay,
  weekday,
  type ProductView,
} from "@/lib/commerce";
import { addDays, kstDay, kstTime } from "@/lib/kst";
import { AlertButton } from "@/services/app/_components/alert-button";
import { Disclosure } from "@/services/app/_components/disclosure";
import { ProductCard } from "@/services/app/_components/product-card";
import {
  CalendarLegend,
  RoundCalendar,
} from "@/services/app/_components/round-calendar";
import { CreatorPhoto } from "@/services/app/_components/creator-photo";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { useNow } from "@/services/app/_components/use-now";
import { useCatalog } from "@/services/app/state/catalog";
import { Cover } from "./cover";

const weekStart = (day: string) =>
  addDays(day, -new Date(`${day}T00:00:00Z`).getUTCDay());

export function HomeContent() {
  const home = useCatalog((s) => s.home.suspend()).data;
  const now = useNow(home?.asOf ?? 0);
  if (!home) return null;
  const today = kstDay(new Date(now));
  const open = home.week.filter((p) => canBuy(saleAt(p.rounds, now)));
  const soon = home.week.filter((p) => saleAt(p.rounds, now).state === "soon");
  // 열린 상품이 없는 주에는 다음에 여는 것, 그것도 없으면 지난 것을 표지 아래에 둔다.
  const picks = [open, soon, home.past].find((list) => list.length) ?? [];
  const rounds = open.flatMap((p) => saleAt(p.rounds, now).round ?? []);
  const period: [string, string] | undefined = rounds.length
    ? [
        kstDay(new Date(rounds.map((r) => r.opensAt).toSorted()[0])),
        kstDay(
          new Date(
            rounds
              .map((r) => r.closesAt)
              .toSorted()
              .at(-1)!,
          ),
        ),
      ]
    : undefined;
  const memos = open.filter((p) => p.detail.memo.text && p.detail.memo.image);
  return (
    <main className="shop-home">
      <Cover banners={home.banners} period={period} />
      {picks.length > 0 && (
        <section
          className="mg-picks"
          aria-label={
            picks === open
              ? "판매 중인 상품"
              : picks === soon
                ? "판매 예정 상품"
                : "지난 공구"
          }
        >
          <ol>
            {picks.slice(0, 6).map((product, index) => (
              <li key={product.id}>
                <ProductCard product={product} number={index + 1} />
              </li>
            ))}
          </ol>
        </section>
      )}
      {memos.length > 0 && <Memos products={memos.slice(0, 3)} />}
      <TwoWeeks today={today} now={now} />
      {picks !== soon && soon.length > 0 && (
        <section className="shop-section mg-next">
          <h2>판매 예정</h2>
          <ul>
            {soon.slice(0, 4).map((product) => (
              <NextRow key={product.id} product={product} now={now} />
            ))}
          </ul>
        </section>
      )}
      {home.collections.map((collection, index) => (
        <section key={collection.title + index} className="shop-section">
          <div
            className="mg-look"
            data-photo={collection.image ? true : undefined}
          >
            {collection.image && (
              <img
                src={collection.image.url}
                width={collection.image.width}
                height={collection.image.height}
                alt=""
                loading="lazy"
              />
            )}
            <div>
              <h2>{collection.title}</h2>
              <ul className="shop-product-grid">
                {collection.products.map((product) => (
                  <li key={product.id}>
                    <ProductCard product={product} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ))}
      {picks !== home.past && home.past.length > 0 && (
        <section className="shop-section">
          <div className="mg-heading">
            <h2>지난 공구</h2>
            <Link href="/products?when=past" className="mg-more">
              모두 보기 <ArrowRightIcon />
            </Link>
          </div>
          <ul className="shop-product-grid mg-five">
            {home.past.slice(0, 5).map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {home.creator && (home.creator.text || home.creator.headline) && (
        <section className="mg-letter">
          <CreatorPhoto image={home.creator.image} alt={home.creator.name} />
          <div>
            <p className="mg-letter-line">{home.creator.headline}</p>
            <p>{home.creator.text.split("\n\n")[0]}</p>
            <Link href="/about" className="mg-more">
              {home.creator.name} 소개 <ArrowRightIcon />
            </Link>
          </div>
        </section>
      )}
      <ShopFooter />
    </main>
  );
}

/** 열려 있는 상품에 직접 쓴 메모. 사진과 글의 자리를 번갈아 놓는다. */
function Memos({ products }: { products: ProductView[] }) {
  return (
    <section className="mg-memos" aria-label="왜 골랐는지">
      {products.map((product) => (
        <article key={product.id}>
          <Link href={`/products/${product.id}`}>
            <img
              src={product.detail.memo.image!.url}
              width={product.detail.memo.image!.width}
              height={product.detail.memo.image!.height}
              alt=""
              loading="lazy"
            />
          </Link>
          <div>
            <h2>{product.detail.memo.title}</h2>
            <p>{product.detail.memo.text.split("\n\n")[0]}</p>
            <Disclosure product={product} />
            <Link href={`/products/${product.id}`} className="mg-more">
              {product.name} <ArrowRightIcon />
            </Link>
          </div>
        </article>
      ))}
    </section>
  );
}

function TwoWeeks({ today, now }: { today: string; now: number }) {
  const from = weekStart(today);
  const days = Array.from({ length: 14 }, (_, i) => addDays(from, i));
  const entries = useCatalog((s) =>
    s.calendar.load({ from, to: days[13] }),
  ).data;
  if (!entries.length) return null;
  return (
    <section className="shop-section">
      <div className="mg-heading">
        <h2>이번 주와 다음 주</h2>
        <Link href="/calendar" className="mg-more">
          공구 달력 <ArrowRightIcon />
        </Link>
      </div>
      <RoundCalendar entries={entries} days={days} now={now} />
      <CalendarLegend />
    </section>
  );
}

/** 여는 날을 크게 적은 한 줄. */
export function NextRow({
  product,
  now,
}: {
  product: ProductView;
  now: number;
}) {
  const { round } = saleAt(product.rounds, now);
  if (!round) return null;
  const opens = new Date(round.opensAt);
  const day = kstDay(opens);
  const image = product.images[0];
  return (
    <li>
      <span
        className="mg-next-day"
        aria-label={momentLabel(round.opensAt, now)}
      >
        {shortDay(day)}
        <small>
          {weekday(day)} {kstTime(opens)}
        </small>
      </span>
      <Link href={`/products/${product.id}`}>
        {image && (
          <img
            src={image.thumb ?? image.url}
            width={image.width}
            height={image.height}
            alt=""
            loading="lazy"
          />
        )}
        <span>
          <b>{product.name}</b>
          {product.priceLabel}
        </span>
      </Link>
      <AlertButton product={product} />
    </li>
  );
}
