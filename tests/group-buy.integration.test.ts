import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient, type Client } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import { emptyProductDetail, type RoundInput } from "@/lib/commerce";
import { fromKst } from "@/lib/kst";

const context = vi.hoisted(() => ({ db: null as Database | null, sms: true }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    get SOLAPI_ENABLED() {
      return context.sms;
    },
    SOLAPI_API_KEY: "fixture-key",
    SOLAPI_API_SECRET: "fixture-secret",
    SOLAPI_SENDER_NUMBER: "0212345678",
    SOLAPI_CHANNEL: "sms",
    SHOP_SHIPPING_FEE: "3000",
    SHOP_FREE_SHIPPING_THRESHOLD: "50000",
    STOCK_RESERVATION_MINUTES: "30",
    PAYMENT_MODE: "test",
    TOSS_CLIENT_KEY: "test_gck_fixture_only",
    TOSS_SECRET_KEY: "test_gsk_fixture_only",
    TOSS_MID: "test-merchant",
    APP_URL: "http://localhost:3000",
  },
}));
import { toss } from "@/server/payments";
import { solapi } from "@/server/notifications";
import {
  alertRepository,
  cartRepository,
  catalogRepository,
  groupBuyRepository,
  orderRepository,
  paymentRepository,
} from "@/server/repository";

let dir: string;
let client: Client;
const customer = { id: "customer", email: "customer@example.test" };
const other = { id: "other", email: "other@example.test" };
const page = { page: 1, limit: 50 };
const address = {
  name: "Test",
  phone: "01000000000",
  postalCode: "12345",
  address: "Test address",
  detail: "",
  memo: "",
};
const clock = (day: string, time: string, ms = 0) =>
  vi.setSystemTime(fromKst(day, time).getTime() + ms);
/** 1월 4일 10:00 에 열고 8일 23:59 에 닫는 회차. */
const january = (extra: Partial<RoundInput> = {}): RoundInput => ({
  opensAt: fromKst("2027-01-04", "10:00").toISOString(),
  closesAt: fromKst("2027-01-08", "23:59").toISOString(),
  shipsOn: "2027-01-12",
  ...extra,
});
const february: RoundInput = {
  opensAt: fromKst("2027-02-01", "10:00").toISOString(),
  closesAt: fromKst("2027-02-05", "23:59").toISOString(),
  shipsOn: "2027-02-09",
};

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "group-buy-test-"));
  client = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  context.db = drizzle(client, { schema }) as unknown as Database;
  context.sms = true;
  await migrate(context.db, { migrationsFolder: "./migrations" });
  vi.useFakeTimers({ toFake: ["Date"] });
  clock("2027-01-05", "12:00");
  for (const user of [customer, other])
    await context.db.insert(schema.appAuthUser).values({
      ...user,
      name: user.id,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  client.close();
  rmSync(dir, { recursive: true, force: true });
});

let serial = 0;
/** 옵션 두 개짜리 상품. 재고는 옵션마다 50개다. */
async function product(rounds?: RoundInput[], name = "serum") {
  const slug = `${name}-${++serial}`;
  const id = await catalogRepository.save(
    {
      name,
      slug,
      categoryId: null,
      description: "",
      status: "active",
      images: [],
      detail: emptyProductDetail(),
      rounds: rounds as never,
      skus: ["A", "B"].map((value) => ({
        code: `${slug}-${value}`,
        options: [{ name: "색상", value }],
        price: 10000,
        active: true,
      })),
    },
    "admin",
  );
  const { skus } = await catalogRepository.findById(id);
  for (const sku of skus)
    await catalogRepository.adjustStock(
      { skuId: sku.id, quantity: 50, reason: "입고", requestKey: uuid() },
      "admin",
    );
  return { id, a: skus[0].id, b: skus[1].id };
}
const order = (skuId: string, quantity = 1, who = customer) =>
  orderRepository.create(
    { items: [{ skuId, quantity }], address, requestKey: uuid() },
    who,
  );

it("여는 시각부터 마감 직전까지만 담고 주문한다", async () => {
  const { a } = await product([january()]);
  clock("2027-01-04", "10:00", -1);
  await expect(order(a)).rejects.toThrow("아직 열지 않았어요");
  await expect(cartRepository.setQuantity(customer.id, a, 1)).rejects.toThrow(
    "오늘 10:00에 열려요",
  );
  clock("2027-01-04", "10:00");
  await expect(order(a)).resolves.toMatchObject({ status: "pending" });
  await cartRepository.setQuantity(customer.id, a, 1);
  clock("2027-01-08", "23:59", -1);
  await expect(order(a)).resolves.toMatchObject({ status: "pending" });
  clock("2027-01-08", "23:59");
  await expect(order(a)).rejects.toMatchObject({ code: "CLOSED" });
  await expect(cartRepository.setQuantity(customer.id, a, 2)).rejects.toThrow(
    "마감됐어요",
  );
  // 미리 담아 둔 상품은 장바구니에서 뺄 수 있다.
  await cartRepository.setQuantity(customer.id, a, 0);
  expect((await cartRepository.find(customer.id)).items).toEqual([]);
});

it("일정이 없는 상품은 늘 팔고, 마감한 상품과 함께는 주문하지 못한다", async () => {
  const always = await product([]);
  const { a } = await product([january()]);
  clock("2027-01-09", "09:00");
  await expect(order(always.a)).resolves.toBeTruthy();
  await expect(
    orderRepository.create(
      {
        items: [always.a, a].map((skuId) => ({ skuId, quantity: 1 })),
        address,
        requestKey: uuid(),
      },
      customer,
    ),
  ).rejects.toThrow("마감됐어요");
});

it("마감 전에 만든 주문도 마감 시각이 지나면 결제하지 못한다", async () => {
  const { a } = await product([january()]);
  clock("2027-01-08", "23:50");
  const late = await order(a);
  // 재고를 30분 잡아 두는 대신 마감까지 9분만 준다.
  expect(late.expiresAt).toEqual(fromKst("2027-01-08", "23:59"));
  const confirm = vi.spyOn(toss, "confirm");
  clock("2027-01-08", "23:59", 1);
  await expect(
    paymentRepository.confirm(
      { orderId: late.number, paymentKey: "key", amount: late.total },
      customer.id,
    ),
  ).rejects.toThrow("만료");
  expect(confirm).not.toHaveBeenCalled();
  // 만료한 주문이 잡아 둔 재고는 돌아온다.
  await orderRepository.expirePending();
  const { skus } = await catalogRepository.findById(
    (await catalogRepository.findAll({ search: "serum", status: "" }, page))
      .items[0].id,
  );
  expect(skus.map((sku) => sku.reserved)).toEqual([0, 0]);
});

it("한 사람 한도는 옵션을 가리지 않고 지난 주문까지 더해 센다", async () => {
  const { id, a, b } = await product([january({ customerLimit: 3 }), february]);
  await cartRepository.setQuantity(customer.id, a, 2);
  await expect(cartRepository.setQuantity(customer.id, b, 2)).rejects.toThrow(
    "3개까지",
  );
  const first = await order(a, 2);
  await expect(order(b, 2)).rejects.toThrow("이미 2개를 주문했어요");
  await expect(order(b, 1)).resolves.toBeTruthy();
  await expect(order(a, 1)).rejects.toMatchObject({ code: "LIMIT" });
  // 다른 사람은 상관없고, 취소한 만큼은 다시 살 수 있다.
  await expect(order(a, 3, other)).resolves.toBeTruthy();
  await orderRepository.cancelUnpaid(first.id, customer.id, customer.id);
  await expect(order(a, 2)).resolves.toBeTruthy();
  // 다음 회차에는 새로 센다.
  clock("2027-02-02", "12:00");
  await expect(order(a, 5)).resolves.toBeTruthy();
  const { rounds } = await catalogRepository.findById(id);
  expect(rounds.map((round) => round.customerLimit)).toEqual([3, null]);
});

it("한 주문에 옵션을 나눠 담아도 한도를 넘지 못한다", async () => {
  const { a, b } = await product([january({ customerLimit: 3 })]);
  await expect(
    orderRepository.create(
      {
        items: [
          { skuId: a, quantity: 2 },
          { skuId: b, quantity: 2 },
        ],
        address,
        requestKey: uuid(),
      },
      customer,
    ),
  ).rejects.toMatchObject({ code: "LIMIT" });
});

it("동시에 들어온 주문도 전체 수량을 넘지 않고, 다 차면 수량 마감이 된다", async () => {
  const { id, a, b } = await product([january({ totalLimit: 3 })]);
  const results = await Promise.allSettled([
    order(a, 1, customer),
    order(b, 1, other),
    order(a, 1, customer),
    order(b, 1, other),
    order(a, 1, customer),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
  const view = await catalogRepository.findById(id, true);
  expect(view.rounds[0].soldOut).toBe(true);
  await expect(order(a)).rejects.toThrow("수량이 모두 나갔어요");
});

it("남은 수량보다 많이 주문하면 줄여 달라고 한다", async () => {
  const { a, b } = await product([january({ totalLimit: 3 })]);
  await order(a, 2, other);
  await expect(order(b, 2)).rejects.toThrow("남은 수량보다 많아요");
  await expect(order(b, 1)).resolves.toBeTruthy();
});

it("주문에 회차와 보내는 날을 남기고, 주문이 있는 일정은 지우지 못한다", async () => {
  const { id, a } = await product([january(), february]);
  const created = await order(a);
  const saved = await orderRepository.findById(created.id, customer.id);
  expect(saved.items[0].shipsOn).toBe("2027-01-12");
  const { rounds, ...view } = await catalogRepository.findById(id);
  const input = {
    id,
    name: view.name,
    slug: view.slug,
    categoryId: null,
    description: "",
    status: "active" as const,
    images: [],
    detail: emptyProductDetail(),
    skus: view.skus.map((sku) => ({
      id: sku.id,
      code: sku.code,
      options: JSON.parse(sku.options),
      price: sku.price,
      active: true,
    })),
  };
  await expect(
    catalogRepository.save({ ...input, rounds: [rounds[1]] }, "admin"),
  ).rejects.toThrow("지울 수 없어요");
  // 일정을 보내지 않으면 그대로 두고, 마감을 늦추면 그때까지 다시 열린다.
  await catalogRepository.save(input, "admin");
  const later = fromKst("2027-01-10", "12:00").toISOString();
  await catalogRepository.save(
    { ...input, rounds: [{ ...rounds[0], closesAt: later }] },
    "admin",
  );
  clock("2027-01-10", "11:00");
  await expect(order(a)).resolves.toBeTruthy();
  expect((await catalogRepository.findById(id)).rounds).toHaveLength(1);
});

it("이번 주와 지난 공구를 나누고 먼저 닫히는 순서로 준다", async () => {
  const names = async (sale: "week" | "past") =>
    (
      await catalogRepository.findAll(
        { search: "", status: "", sale },
        page,
        true,
      )
    ).items.map((item) => item.name);
  await product([february], "soon");
  await product([], "always");
  await product([january()], "friday");
  await product(
    [january({ closesAt: fromKst("2027-01-06", "23:59").toISOString() })],
    "wednesday",
  );
  expect(await names("week")).toEqual([
    "wednesday",
    "friday",
    "always",
    "soon",
  ]);
  expect(await names("past")).toEqual([]);
  clock("2027-01-20", "12:00");
  expect(await names("week")).toEqual(["always", "soon"]);
  expect(await names("past")).toEqual(["friday", "wednesday"]);
  const rows = await groupBuyRepository.findBetween(
    fromKst("2027-01-08"),
    fromKst("2027-02-02"),
  );
  expect(rows.map((row) => row.product.name)).toEqual(["friday", "soon"]);
});

it("마감한 상품이 다시 열리면 낮에 한 번만 알리고 번호를 지운다", async () => {
  const { id } = await product([january(), february]);
  const request = {
    productId: id,
    phone: "01012345678",
    agreed: true as const,
  };
  await expect(alertRepository.request(request, customer.id)).rejects.toThrow(
    "지금 살 수 있는",
  );
  clock("2027-01-10", "12:00");
  await alertRepository.request(request, customer.id);
  await alertRepository.request(request, customer.id);
  await alertRepository.request(request, other.id);
  await alertRepository.cancel(id, other.id);
  expect(await alertRepository.findMine(customer.id)).toEqual([id]);
  expect((await catalogRepository.findById(id)).waiting).toBe(1);
  expect(await catalogRepository.findById(id, true)).not.toHaveProperty(
    "waiting",
  );

  const send = vi.spyOn(solapi, "send").mockResolvedValue("message");
  await alertRepository.processOpened();
  clock("2027-02-01", "22:00");
  await alertRepository.processOpened();
  expect(send).not.toHaveBeenCalled();
  clock("2027-02-02", "10:05");
  context.sms = false;
  await alertRepository.processOpened();
  expect(await alertRepository.phonesOf(id)).toEqual(["01012345678"]);
  context.sms = true;
  await Promise.all([
    alertRepository.processOpened(),
    alertRepository.processOpened(),
  ]);
  await alertRepository.processOpened();
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0]).toMatchObject({ to: "01012345678" });
  const [row] = await context
    .db!.select()
    .from(schema.openAlerts)
    .where(eq(schema.openAlerts.customerId, customer.id));
  expect(row).toMatchObject({ status: "sent", phone: "" });
});
