"use client";
import Link from "next/link";
import {
  longDay,
  saleAt,
  weekBands,
  weekday,
  type CalendarEntry,
} from "@/lib/commerce";
import { kstDay, kstTime } from "@/lib/kst";

const stateOf = (entry: CalendarEntry, now: number) =>
  saleAt([entry.round], now).state;

/** 공구 달력. 상품마다 여는 날부터 마감일까지 띠로 이어지고, 보내는 날에는 상품 사진이 작게 놓인다. */
export function RoundCalendar({
  entries,
  days,
  now,
  month,
  selected,
  onSelect,
}: {
  entries: CalendarEntry[];
  /** 일요일부터 시작하는 온전한 주들. */
  days: string[];
  now: number;
  /** 주면 다른 달의 날을 흐리게 한다. */
  month?: string;
  selected?: string;
  onSelect?(day: string): void;
}) {
  const today = kstDay(new Date(now));
  const weeks = Array.from({ length: days.length / 7 }, (_, i) =>
    days.slice(i * 7, i * 7 + 7),
  );
  return (
    <div className="mg-calendar">
      <div className="mg-weekdays" aria-hidden="true">
        {weeks[0].map((day) => (
          <span key={day}>{weekday(day)}</span>
        ))}
      </div>
      {weeks.map((week) => {
        const bands = weekBands(entries, week);
        return (
          <div key={week[0]} className="mg-week">
            {week.map((day, column) => {
              const ships = entries.filter(
                ({ round }) => round.shipsOn === day,
              );
              const inside = (
                <>
                  <span className="mg-day-number">{Number(day.slice(8))}</span>
                  {ships.length > 0 && (
                    <span className="mg-ships">
                      {ships
                        .slice(0, 2)
                        .map(({ productId, image }) =>
                          image ? (
                            <img
                              key={productId}
                              src={image.thumb ?? image.url}
                              alt=""
                              loading="lazy"
                            />
                          ) : null,
                        )}
                      <span className="sr-only">
                        발송 예정 상품 {ships.length}개
                      </span>
                    </span>
                  )}
                </>
              );
              const shared = {
                className: "mg-day",
                style: { gridColumn: column + 1 },
                "data-today": day === today || undefined,
                "data-outside":
                  (month && day.slice(0, 7) !== month) || undefined,
              };
              return onSelect ? (
                <button
                  key={day}
                  type="button"
                  {...shared}
                  aria-pressed={day === selected}
                  aria-label={longDay(day)}
                  onClick={() => onSelect(day)}
                >
                  {inside}
                </button>
              ) : (
                <div key={day} {...shared}>
                  {inside}
                </div>
              );
            })}
            {bands.map(({ entry, from, to, lane, startsHere, endsHere }) => (
              <Link
                key={entry.round.id}
                href={`/products/${entry.productId}`}
                className="mg-band"
                data-state={stateOf(entry, now)}
                data-start={startsHere || undefined}
                data-end={endsHere || undefined}
                style={{
                  gridColumn: `${from + 1} / ${to + 2}`,
                  gridRow: lane + 2,
                }}
                title={`${entry.name} · ${longDay(kstDay(new Date(entry.round.opensAt)))} ${kstTime(new Date(entry.round.opensAt))} 시작 · ${longDay(kstDay(new Date(entry.round.closesAt)))} ${kstTime(new Date(entry.round.closesAt))} 마감`}
              >
                <span>{entry.name}</span>
                {entry.round.soldOut && stateOf(entry, now) === "soldout" ? (
                  <small>품절</small>
                ) : (
                  endsHere && to > from + 1 && <small>마감</small>
                )}
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function CalendarLegend() {
  return (
    <ul className="mg-legend">
      <li data-state="open">판매 중</li>
      <li data-state="soon">판매 예정</li>
      <li data-state="closed">마감</li>
      <li data-state="ship">사진은 발송 예정일</li>
    </ul>
  );
}
