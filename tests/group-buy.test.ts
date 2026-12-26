import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addMonths,
  alertSchema,
  canBuy,
  compareSale,
  inSaleFilter,
  momentLabel,
  monthDays,
  roundsSchema,
  saleAt,
  saleLabel,
  weekBands,
  type RoundView,
} from "@/lib/commerce";
import { addDays, fromKst, kstDay, kstTime } from "@/lib/kst";
import { sampleCart, sampleCatalog, sampleData } from "@/lib/sample-shop";

const at = (day: string, time: string) => fromKst(day, time).getTime();
const round = (
  opens: [string, string],
  closes: [string, string],
  extra: Partial<RoundView> = {},
): RoundView => ({
  id: opens.join(),
  opensAt: fromKst(...opens).toISOString(),
  closesAt: fromKst(...closes).toISOString(),
  shipsOn: addDays(closes[0], 4),
  customerLimit: null,
  totalLimit: null,
  soldOut: false,
  ...extra,
});
const january = round(["2027-01-04", "10:00"], ["2027-01-08", "23:59"]);
const february = round(["2027-02-01", "10:00"], ["2027-02-05", "23:59"]);

describe("한국 시간", () => {
  it("브라우저나 서버의 시간대와 상관없이 같은 시점을 가리킨다", () => {
    expect(fromKst("2027-01-04", "10:00").toISOString()).toBe(
      "2027-01-04T01:00:00.000Z",
    );
    // UTC 로는 전날인 새벽도 한국 날짜로 읽는다.
    const dawn = new Date("2027-01-03T15:30:00Z");
    expect([kstDay(dawn), kstTime(dawn)]).toEqual(["2027-01-04", "00:30"]);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
  });
});

describe("열리고 닫히는 시각", () => {
  it.each([
    ["2027-01-04", "09:59", "soon"],
    ["2027-01-04", "10:00", "open"],
    ["2027-01-08", "23:58", "open"],
    ["2027-01-08", "23:59", "soon"],
    ["2027-02-05", "23:59", "closed"],
  ])("%s %s 에는 %s", (day, time, state) => {
    expect(saleAt([february, january], at(day, time)).state).toBe(state);
  });
  it("마감 1밀리초 전까지만 살 수 있다", () => {
    const closes = Date.parse(january.closesAt);
    expect(canBuy(saleAt([january], closes - 1))).toBe(true);
    expect(canBuy(saleAt([january], closes))).toBe(false);
  });
  it("일정이 없으면 늘 살 수 있고, 수량이 다 차면 열려 있어도 살 수 없다", () => {
    expect(saleAt([], 0)).toEqual({ state: "always", round: null });
    const full = saleAt(
      [{ ...january, soldOut: true }],
      at("2027-01-05", "12:00"),
    );
    expect(full.state).toBe("soldout");
    expect(canBuy(full)).toBe(false);
  });
  it("오늘과 내일은 한국 날짜로 말한다", () => {
    const now = at("2027-01-07", "23:30");
    expect(momentLabel(january.closesAt, now)).toBe("내일 23:59");
    expect(
      saleLabel(
        saleAt([january], at("2027-01-08", "00:10")),
        at("2027-01-08", "00:10"),
      ),
    ).toBe("오늘 23:59 마감");
    expect(saleLabel(saleAt([february], now), now)).toBe(
      "2.01 (월) 10:00 열려요",
    );
    expect(saleLabel(saleAt([february], now), now, "short")).toBe(
      "2.01 (월) 10:00 시작",
    );
  });
});

describe("일정 입력", () => {
  const input = ({ id: _id, soldOut: _soldOut, ...rest }: RoundView) => rest;
  it("겹치거나 앞뒤가 바뀐 일정을 받지 않는다", () => {
    expect(
      roundsSchema.safeParse([input(january), input(february)]).success,
    ).toBe(true);
    const overlap = round(["2027-01-08", "12:00"], ["2027-01-10", "12:00"]);
    expect(
      roundsSchema.safeParse([input(overlap), input(january)]).success,
    ).toBe(false);
    expect(
      roundsSchema.safeParse([{ ...input(january), closesAt: january.opensAt }])
        .success,
    ).toBe(false);
    expect(
      roundsSchema.safeParse([{ ...input(january), shipsOn: "2027-01-07" }])
        .success,
    ).toBe(false);
    expect(
      roundsSchema.safeParse([{ ...input(january), customerLimit: 0 }]).success,
    ).toBe(false);
  });
  it("알림은 휴대폰 번호와 동의가 있어야 신청할 수 있다", () => {
    const base = {
      productId: "a",
      phone: "010-1234-5678",
      agreed: true as const,
    };
    expect(alertSchema.parse(base).phone).toBe("01012345678");
    expect(
      alertSchema.safeParse({ ...base, phone: "02-123-4567" }).success,
    ).toBe(false);
    expect(alertSchema.safeParse({ ...base, agreed: false }).success).toBe(
      false,
    );
  });
});

describe("달력", () => {
  it("온전한 주로 채우고 띠를 겹치지 않게 놓는다", () => {
    const days = monthDays("2027-01");
    expect([days[0], days.at(-1), days.length]).toEqual([
      "2026-12-27",
      "2027-02-06",
      42,
    ]);
    const entry = (name: string, value: RoundView) => ({
      productId: name,
      name,
      image: null,
      round: value,
    });
    const long = round(["2027-01-01", "10:00"], ["2027-01-06", "00:00"]);
    const bands = weekBands(
      [entry("b", january), entry("a", long), entry("c", february)],
      days.slice(7, 14),
    );
    expect(
      bands.map(({ entry: { name }, from, to, lane, startsHere, endsHere }) => [
        name,
        from,
        to,
        lane,
        startsHere,
        endsHere,
      ]),
    ).toEqual([
      // 0시에 닫으면 그 전날까지가 띠다.
      ["a", 0, 2, 0, false, true],
      ["b", 1, 5, 1, true, true],
    ]);
  });
});

describe("견본 일정", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());
  it("어느 날 어느 시각에 열어도 열린 것, 곧 열 것, 지난 것이 모두 있다", () => {
    for (let hour = 0; hour < 24 * 9; hour += 5) {
      vi.setSystemTime(at("2028-02-25", "00:00") + hour * 3_600_000);
      const now = Date.now();
      const states = sampleData.products.map(
        (product) => saleAt(product.rounds, now).state,
      );
      expect(
        states.filter((state) => state === "open").length,
      ).toBeGreaterThanOrEqual(6);
      expect(states).toContain("soon");
      expect(states).toContain("closed");
      for (const { rounds } of sampleData.products)
        expect(
          roundsSchema.safeParse(
            rounds.map(({ id: _id, soldOut: _soldOut, ...rest }) => rest),
          ).success,
        ).toBe(true);
    }
  });
  it("이번 주와 지난 공구가 한 상품도 빠짐없이 나뉘고 먼저 닫히는 순서다", async () => {
    vi.setSystemTime(at("2027-03-03", "12:00"));
    const now = Date.now();
    const page = { page: 1, limit: 100 };
    const find = async (sale: "week" | "past") =>
      (await sampleCatalog.findAll({ search: "", status: "", sale }, page))
        .items;
    const [week, past] = [await find("week"), await find("past")];
    expect(week.length + past.length).toBe(sampleData.products.length);
    expect(week.every((p) => inSaleFilter(p.rounds, now, "week"))).toBe(true);
    for (const list of [week, past])
      expect(
        list.toSorted((a, b) => compareSale(a.rounds, b.rounds, now)),
      ).toEqual(list);
  });
  it("견본 장바구니도 열기 전, 마감 뒤, 한도를 막는다", async () => {
    vi.setSystemTime(at("2027-03-03", "12:00"));
    const now = Date.now();
    const pick = (state: string) =>
      sampleData.products.find((p) => saleAt(p.rounds, now).state === state)!;
    await expect(
      sampleCart.setQuantity(pick("soon").skus[0].id, 1),
    ).rejects.toThrow("아직 열지 않았어요");
    await expect(
      sampleCart.setQuantity(pick("closed").skus[0].id, 1),
    ).rejects.toThrow("마감됐어요");
    const limited = sampleData.products.find(
      (p) =>
        saleAt(p.rounds, now).state === "open" &&
        saleAt(p.rounds, now).round!.customerLimit,
    )!;
    const limit = saleAt(limited.rounds, now).round!.customerLimit!;
    await expect(
      sampleCart.setQuantity(limited.skus[0].id, limit + 1),
    ).rejects.toThrow(`${limit}개까지`);
  });
});
