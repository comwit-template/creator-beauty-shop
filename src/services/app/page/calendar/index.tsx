"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@comwit/ui/icons";
import {
  addMonths,
  longDay,
  monthDays,
  type CalendarEntry,
} from "@/lib/commerce";
import { kstDay, kstTime } from "@/lib/kst";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import {
  CalendarLegend,
  RoundCalendar,
} from "@/services/app/_components/round-calendar";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { useNow } from "@/services/app/_components/use-now";
import { useCatalog } from "@/services/app/state/catalog";

const english = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});

/** 공구 달력. 날을 누르면 그날 열고, 마감하고, 보내는 상품이 옆(휴대폰은 아래)에 나온다. */
export default function Calendar() {
  const [start] = useState(() => Date.now());
  const now = useNow(start);
  const today = kstDay(new Date(now));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState<string>();
  const selected = picked ?? today;
  const days = monthDays(month);
  const calendar = useCatalog((s) =>
    s.calendar.load({ from: days[0], to: days.at(-1)! }),
  );
  function move(offset: number) {
    const next = addMonths(month, offset);
    setMonth(next);
    setPicked(next === today.slice(0, 7) ? undefined : `${next}-01`);
  }
  return (
    <AppScreen>
      <main className="shop-section mg-calendar-page">
        <header>
          <h1>
            <span className="sr-only">공구 달력 </span>
            <span className="mg-serif" aria-hidden="true">
              {english.format(new Date(`${month}-01T00:00:00Z`))}
            </span>
            <small>
              {month.slice(0, 4)}년 {Number(month.slice(5))}월
            </small>
          </h1>
          <div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="이전 달"
              onClick={() => move(-1)}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="다음 달"
              onClick={() => move(1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </header>
        {calendar.isError ? (
          <p role="alert">{calendar.error}</p>
        ) : (
          <div className="mg-calendar-body" aria-busy={calendar.isFetching}>
            <div>
              <RoundCalendar
                entries={calendar.data}
                days={days}
                month={month}
                now={now}
                selected={selected}
                onSelect={setPicked}
              />
              <CalendarLegend />
            </div>
            <Agenda day={selected} entries={calendar.data} />
          </div>
        )}
      </main>
      <ShopFooter />
    </AppScreen>
  );
}

function Agenda({ day, entries }: { day: string; entries: CalendarEntry[] }) {
  const closing = (entry: CalendarEntry) =>
    kstDay(new Date(Date.parse(entry.round.closesAt) - 1));
  const opening = (entry: CalendarEntry) =>
    kstDay(new Date(entry.round.opensAt));
  const groups: [string, CalendarEntry[], (entry: CalendarEntry) => string][] =
    [
      [
        "판매 시작",
        entries.filter((entry) => opening(entry) === day),
        ({ round }) => kstTime(new Date(round.opensAt)),
      ],
      [
        "마감",
        entries.filter((entry) => closing(entry) === day),
        ({ round }) => kstTime(new Date(round.closesAt)),
      ],
      [
        "발송 예정",
        entries.filter(({ round }) => round.shipsOn === day),
        () => "",
      ],
      [
        "판매 기간",
        entries.filter((entry) => opening(entry) < day && closing(entry) > day),
        () => "",
      ],
    ];
  const shown = groups.filter(([, items]) => items.length);
  return (
    <aside className="mg-agenda" aria-live="polite">
      <h2>{longDay(day)}</h2>
      {shown.length === 0 && <p>이날은 공구 일정이 없습니다.</p>}
      {shown.map(([title, items, when]) => (
        <section key={title}>
          <h3>{title}</h3>
          <ul>
            {items.map((entry) => (
              <li key={entry.round.id}>
                <Link href={`/products/${entry.productId}`}>
                  {entry.image && (
                    <img
                      src={entry.image.thumb ?? entry.image.url}
                      alt=""
                      loading="lazy"
                    />
                  )}
                  <span>{entry.name}</span>
                  <small>{when(entry)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </aside>
  );
}
