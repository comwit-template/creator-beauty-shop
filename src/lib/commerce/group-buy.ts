import { z } from "zod";
import { addDays, kstDay, kstTime } from "@/lib/kst";

/**
 * 공동구매 일정(회차) 하나. 여는 시각과 마감 시각은 UTC ISO 문자열로 주고받고, 화면과 관리자에서는 한국 시간으로 보여 준다.
 * 마감 시각이 되는 순간부터 살 수 없다(`opensAt <= 지금 < closesAt`).
 *
 * 일정이 하나도 없는 상품은 늘 살 수 있다. 하나라도 있으면 열린 회차에서만 살 수 있다.
 */
export const roundSchema = z
  .object({
    id: z.string().uuid().optional(),
    opensAt: z.string().datetime({ message: "여는 날과 시각을 정해 주세요." }),
    closesAt: z
      .string()
      .datetime({ message: "마감하는 날과 시각을 정해 주세요." }),
    /** 보내는 날(한국 날짜). */
    shipsOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "보내는 날을 정해 주세요."),
    /** 한 사람이 이 회차에서 살 수 있는 수량. 비우면 제한이 없다. */
    customerLimit: z.number().int().min(1).max(99).nullable().default(null),
    /** 이 회차에서 받을 전체 수량. 비우면 재고만 본다. */
    totalLimit: z.number().int().min(1).max(1_000_000).nullable().default(null),
  })
  .superRefine((round, ctx) => {
    const opens = new Date(round.opensAt);
    const closes = new Date(round.closesAt);
    if (closes <= opens)
      ctx.addIssue({
        code: "custom",
        path: ["closesAt"],
        message: "마감은 여는 시각보다 뒤여야 해요.",
      });
    else if (round.shipsOn < kstDay(new Date(closes.getTime() - 1)))
      ctx.addIssue({
        code: "custom",
        path: ["shipsOn"],
        message: "보내는 날은 마감하는 날보다 빠를 수 없어요.",
      });
  });
export const roundsSchema = z
  .array(roundSchema)
  .max(60)
  .superRefine((rounds, ctx) => {
    const sorted = rounds.toSorted((a, b) =>
      a.opensAt.localeCompare(b.opensAt),
    );
    if (
      sorted.some(
        (round, i) =>
          i > 0 && new Date(round.opensAt) < new Date(sorted[i - 1].closesAt),
      )
    )
      ctx.addIssue({
        code: "custom",
        message: "같은 상품의 공구 일정이 서로 겹쳐요.",
      });
  });
export type RoundInput = z.input<typeof roundSchema>;
export type RoundView = z.output<typeof roundSchema> & {
  id: string;
  /** 이 회차에 받기로 한 수량이 다 찼다. 남은 수는 밝히지 않는다. */
  soldOut: boolean;
};

/** always 상시 판매, soon 열기 전, open 여는 중, soldout 수량 마감, closed 마감 */
export type SaleState = "always" | "soon" | "open" | "soldout" | "closed";
export type Sale = { state: SaleState; round: RoundView | null };

const time = (value: string) => new Date(value).getTime();

/** 지금 살 수 있는지. 서버의 주문 검사, 화면, 견본 상점이 모두 이 함수 하나로 정한다. */
export function saleAt(rounds: RoundView[], now: number): Sale {
  if (!rounds.length) return { state: "always", round: null };
  const current = rounds.find(
    (round) => time(round.opensAt) <= now && now < time(round.closesAt),
  );
  if (current)
    return { state: current.soldOut ? "soldout" : "open", round: current };
  const next = rounds
    .filter((round) => time(round.opensAt) > now)
    .toSorted((a, b) => time(a.opensAt) - time(b.opensAt))[0];
  if (next) return { state: "soon", round: next };
  const last = rounds.toSorted(
    (a, b) => time(b.closesAt) - time(a.closesAt),
  )[0];
  return { state: "closed", round: last };
}
export const canBuy = ({ state }: Sale) =>
  state === "always" || state === "open";

export type SaleFilter = "week" | "past";
/** 이번 주에는 지금 살 수 있거나 곧 여는 상품, 지난 공구에는 마감한 상품이 들어간다. */
export const inSaleFilter = (
  rounds: RoundView[],
  now: number,
  filter: SaleFilter,
) => (saleAt(rounds, now).state === "closed") === (filter === "past");
/** 서버 목록과 같은 순서: 열린 것부터 먼저 닫히는 순, 상시 판매, 곧 여는 순. 지난 공구는 최근에 닫은 순. */
export function compareSale(
  a: RoundView[],
  b: RoundView[],
  now: number,
): number {
  const rank = (rounds: RoundView[]) => {
    const { state, round } = saleAt(rounds, now);
    if (!round) return [1, 0];
    if (state === "soon") return [2, time(round.closesAt)];
    if (state === "closed") return [3, -time(round.closesAt)];
    return [0, time(round.closesAt)];
  };
  const [x, y] = [rank(a), rank(b)];
  return x[0] - y[0] || x[1] - y[1];
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
/** '12.27' */
export const shortDay = (day: string) =>
  `${Number(day.slice(5, 7))}.${day.slice(8, 10)}`;
export const weekday = (day: string) =>
  WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()];
/** '12월 27일 (일)' */
export const longDay = (day: string) =>
  `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일 (${weekday(day)})`;
/** 오늘과 내일은 말로, 나머지는 날짜로 적는다. 시각은 한국 시간이다. */
export function momentLabel(value: string, now: number): string {
  const date = new Date(value);
  const day = kstDay(date);
  const today = kstDay(new Date(now));
  const name =
    day === today
      ? "오늘"
      : day === addDays(today, 1)
        ? "내일"
        : `${shortDay(day)} (${weekday(day)})`;
  return `${name} ${kstTime(date)}`;
}
/** 카드와 장바구니에 붙는 한 줄. */
export function saleLabel(
  { state, round }: Sale,
  now: number,
  style: "short" | "default" = "default",
): string {
  if (!round) return "";
  if (state === "open") return `${momentLabel(round.closesAt, now)} 마감`;
  if (state === "soon")
    return `${momentLabel(round.opensAt, now)} ${style === "short" ? "시작" : "열려요"}`;
  if (state === "soldout")
    return style === "short" ? "이번 공구 품절" : "수량 마감";
  return `${shortDay(kstDay(new Date(round.closesAt)))} ${style === "short" ? "마감" : "마감했어요"}`;
}

/** 달력의 띠 하나. */
export type CalendarEntry = {
  productId: string;
  name: string;
  image: { url: string; thumb?: string } | null;
  round: RoundView;
};
export const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
/** 달력 한 장에 보이는 날. 일요일에 시작하는 온전한 주로 채운다. */
export function monthDays(month: string): string[] {
  const first = `${month}-01`;
  const start = addDays(first, -new Date(`${first}T00:00:00Z`).getUTCDay());
  const days: string[] = [];
  for (let day = start; days.length % 7 || day.slice(0, 7) <= month;) {
    days.push(day);
    day = addDays(day, 1);
  }
  return days;
}
export function addMonths(month: string, offset: number): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}
export type Band = {
  entry: CalendarEntry;
  /** 이 주에서 시작하고 끝나는 칸(0~6). */
  from: number;
  to: number;
  /** 앞뒤 주로 이어지는지. */
  startsHere: boolean;
  endsHere: boolean;
  lane: number;
};
/** 한 주에 걸치는 띠를 겹치지 않게 줄에 놓는다. `days` 는 이어진 7일(또는 그 이상)이다. */
export function weekBands(entries: CalendarEntry[], days: string[]): Band[] {
  const lanes: number[] = [];
  return entries
    .map((entry) => ({
      entry,
      open: kstDay(new Date(entry.round.opensAt)),
      close: kstDay(new Date(time(entry.round.closesAt) - 1)),
    }))
    .filter(({ open, close }) => open <= days.at(-1)! && close >= days[0])
    .toSorted(
      (a, b) =>
        a.open.localeCompare(b.open) ||
        b.close.localeCompare(a.close) ||
        a.entry.name.localeCompare(b.entry.name),
    )
    .map(({ entry, open, close }) => {
      const from = open < days[0] ? 0 : days.indexOf(open);
      const to = close > days.at(-1)! ? days.length - 1 : days.indexOf(close);
      let lane = lanes.findIndex((end) => end < from);
      if (lane < 0) lane = lanes.length;
      lanes[lane] = to;
      return {
        entry,
        from,
        to,
        startsHere: open >= days[0],
        endsHere: close <= days.at(-1)!,
        lane,
      };
    });
}
