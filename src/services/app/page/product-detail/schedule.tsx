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
    ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분 남았어요`
    : `${minutes}분 남았어요`;
};
const heading = {
  always: "",
  open: "지금 열려 있어요",
  soon: "아직 열지 않았어요",
  soldout: "이번 수량이 모두 나갔어요",
  closed: "마감한 공동구매예요",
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
    ["여는 날", ...dayAndTime(round.opensAt)],
    ["마감", ...dayAndTime(round.closesAt)],
    ["보내는 날", longDay(round.shipsOn), ""],
  ];
  return (
    <section className="mg-schedule" data-state={state} aria-label="공구 일정">
      <p role="status">
        {heading[state]}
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
        <small>한 사람이 {round.customerLimit}개까지 살 수 있어요.</small>
      )}
    </section>
  );
}
