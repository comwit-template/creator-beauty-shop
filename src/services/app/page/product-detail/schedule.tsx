"use client";
import { longDay, saleAt, type ProductView } from "@/lib/commerce";
import { kstDay, kstTime } from "@/lib/kst";

const dayAndTime = (value: string) => {
  const date = new Date(value);
  return [longDay(kstDay(date)), kstTime(date)];
};
const left = (until: number) => {
  const minutes = Math.max(1, Math.ceil(until / 60_000));
  return minutes >= 60
    ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분 남음`
    : `${minutes}분 남음`;
};
const heading = {
  always: "",
  open: "판매 중",
  soon: "판매 예정",
  soldout: "이번 공구 품절",
  closed: "판매 마감",
};

/** 이번(또는 지난) 회차의 여는 날, 마감, 보내는 날. 상시 상품이면 나오지 않는다. */
export function Schedule({
  product,
  now,
}: {
  product: ProductView;
  now: number;
}) {
  const { state, round } = saleAt(product.rounds, now);
  if (!round) return null;
  const until = Date.parse(round.closesAt) - now;
  const rows = [
    ["판매 시작", ...dayAndTime(round.opensAt)],
    ["마감", ...dayAndTime(round.closesAt)],
    ["발송 예정", longDay(round.shipsOn), ""],
  ];
  return (
    <section className="mg-schedule" data-state={state} aria-label="공구 일정">
      <p role="status">
        {state === "open" &&
        !product.skus.some((sku) => sku.active && sku.available > 0)
          ? "품절"
          : heading[state]}
        {state === "open" && until < 24 * 3_600_000 && (
          <span>{left(until)}</span>
        )}
      </p>
      <dl>
        {rows.map(([name, day, time]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {day} {time && <span>{time}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {round.customerLimit !== null && (
        <small>1인당 최대 {round.customerLimit}개</small>
      )}
    </section>
  );
}
