import "server-only";
import {
  and,
  asc,
  eq,
  gt,
  inArray,
  isNull,
  lt,
  notInArray,
  sql,
} from "drizzle-orm";
import { getDb } from "@/server/db";
import { groupBuys, orderItems, orders, products } from "@/server/db/schema";
import {
  canBuy,
  momentLabel,
  saleAt,
  type RoundInput,
  type RoundView,
} from "@/lib/commerce";
import type { AddStatement } from "./atomic";
import { ensure, stamp, updated, type Executor } from "./commerce-support";
import { uuid } from "./id";

type Row = typeof groupBuys.$inferSelect;

/** 회차마다 팔린 수. 취소하거나 만료된 주문과 환불한 수량은 뺀다. 결제를 기다리는 주문은 자리를 잡고 있으므로 넣는다. */
async function soldIn(tx: Executor, roundIds: string[], customerId?: string) {
  if (!roundIds.length) return new Map<string, number>();
  const rows = await tx
    .select({
      id: orderItems.groupBuyId,
      sold: sql<number>`sum(${orderItems.quantity} - ${orderItems.refundedQuantity})`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        inArray(orderItems.groupBuyId, roundIds),
        notInArray(orders.status, ["cancelled", "expired"]),
        customerId ? eq(orders.customerId, customerId) : undefined,
      ),
    )
    .groupBy(orderItems.groupBuyId);
  return new Map(rows.map((row) => [row.id!, Number(row.sold)]));
}
const present = (row: Row, sold: Map<string, number>): RoundView => ({
  id: row.id,
  opensAt: row.opensAt.toISOString(),
  closesAt: row.closesAt.toISOString(),
  shipsOn: row.shipsOn,
  customerLimit: row.customerLimit,
  totalLimit: row.totalLimit,
  soldOut: row.totalLimit !== null && (sold.get(row.id) ?? 0) >= row.totalLimit,
});
const limited = (rows: Row[]) =>
  rows.filter((row) => row.totalLimit !== null).map((row) => row.id);

/** 상품마다 지우지 않은 일정을 여는 순서로 준다. */
export async function roundsOf(tx: Executor, productIds: string[]) {
  const result = new Map<string, RoundView[]>(productIds.map((id) => [id, []]));
  if (!productIds.length) return result;
  const rows = await tx
    .select()
    .from(groupBuys)
    .where(
      and(
        inArray(groupBuys.productId, productIds),
        isNull(groupBuys.deletedAt),
      ),
    )
    .orderBy(asc(groupBuys.opensAt));
  const sold = await soldIn(tx, limited(rows));
  for (const row of rows) result.get(row.productId)!.push(present(row, sold));
  return result;
}

/** 상품 저장과 한 묶음으로 일정을 바꾼다. 주문이 들어온 회차는 날짜와 수량만 고칠 수 있고 지울 수 없다. */
export async function saveRounds(
  tx: Executor,
  add: AddStatement,
  productId: string,
  rounds: RoundInput[],
) {
  const saved = await tx
    .select()
    .from(groupBuys)
    .where(
      and(eq(groupBuys.productId, productId), isNull(groupBuys.deletedAt)),
    );
  for (const round of rounds) {
    ensure(
      !round.id || saved.some((row) => row.id === round.id),
      "이 상품의 공구 일정만 고칠 수 있어요.",
    );
    const data = {
      productId,
      opensAt: new Date(round.opensAt),
      closesAt: new Date(round.closesAt),
      shipsOn: round.shipsOn,
      customerLimit: round.customerLimit ?? null,
      totalLimit: round.totalLimit ?? null,
    };
    if (round.id)
      add(
        tx
          .update(groupBuys)
          .set({ ...data, ...updated() })
          .where(eq(groupBuys.id, round.id)),
      );
    else add(tx.insert(groupBuys).values({ id: uuid(), ...data, ...stamp() }));
  }
  for (const row of saved)
    if (!rounds.some((round) => round.id === row.id)) {
      const [ordered] = await tx
        .select({ id: orderItems.id })
        .from(orderItems)
        .where(eq(orderItems.groupBuyId, row.id))
        .limit(1);
      ensure(!ordered, "주문이 들어온 공구 일정은 지울 수 없어요.");
      add(
        tx
          .update(groupBuys)
          .set({ deletedAt: new Date(), ...updated() })
          .where(eq(groupBuys.id, row.id)),
      );
    }
}

/**
 * 지금 살 수 있는지 보고 상품마다 열린 회차를 돌려준다. 열기 전, 마감 뒤, 수량 초과는 모두 여기서 막는다.
 * `lines` 의 수량은 같은 상품의 옵션을 모두 더한 값이다. 시각은 서버의 지금을 쓴다.
 */
export async function requireOpen(
  tx: Executor,
  lines: { productId: string; name: string; quantity: number }[],
  customerId: string,
): Promise<Map<string, RoundView>> {
  const now = Date.now();
  const wanted = new Map<string, { name: string; quantity: number }>();
  for (const { productId, name, quantity } of lines)
    wanted.set(productId, {
      name,
      quantity: quantity + (wanted.get(productId)?.quantity ?? 0),
    });
  const open = new Map<string, RoundView>();
  for (const [productId, rounds] of await roundsOf(tx, [...wanted.keys()])) {
    const sale = saleAt(rounds, now);
    const { name } = wanted.get(productId)!;
    ensure(
      sale.state !== "soon",
      `${name}: 아직 열지 않았어요. ${sale.round ? momentLabel(sale.round.opensAt, now) : ""}에 열려요.`,
      "NOT_OPEN",
    );
    ensure(
      sale.state !== "closed",
      `${name}: 공동구매가 마감됐어요.`,
      "CLOSED",
    );
    ensure(
      canBuy(sale),
      `${name}: 이번 공구 수량이 모두 나갔어요.`,
      "OUT_OF_STOCK",
    );
    if (sale.round) open.set(productId, sale.round);
  }
  const ids = [...open.values()].map((round) => round.id);
  const [sold, mine] = [
    await soldIn(tx, ids),
    await soldIn(tx, ids, customerId),
  ];
  for (const [productId, round] of open) {
    const { name, quantity } = wanted.get(productId)!;
    const already = mine.get(round.id) ?? 0;
    ensure(
      round.customerLimit === null || already + quantity <= round.customerLimit,
      `${name}: 한 사람이 ${round.customerLimit}개까지 살 수 있어요.` +
        (already ? ` 이미 ${already}개를 주문했어요.` : ""),
      "LIMIT",
    );
    ensure(
      round.totalLimit === null ||
        (sold.get(round.id) ?? 0) + quantity <= round.totalLimit,
      `${name}: 이번 공구에 남은 수량보다 많아요. 수량을 줄여 주세요.`,
      "OUT_OF_STOCK",
    );
  }
  return open;
}

/** 이 손님이 회차마다 더 살 수 있는 수. 제한이 없는 회차는 나오지 않는다. */
export async function remainingFor(
  tx: Executor,
  rounds: RoundView[],
  customerId: string,
) {
  const counted = rounds.filter((round) => round.customerLimit !== null);
  const mine = await soldIn(
    tx,
    counted.map((round) => round.id),
    customerId,
  );
  return new Map(
    counted.map((round) => [
      round.id,
      Math.max(0, round.customerLimit! - (mine.get(round.id) ?? 0)),
    ]),
  );
}

/** 기간에 걸치는 모든 회차와 상품. 공개한 상품만 준다. */
export async function findBetween(from: Date, to: Date) {
  const db = await getDb();
  const rows = await db
    .select({ round: groupBuys, product: products })
    .from(groupBuys)
    .innerJoin(products, eq(products.id, groupBuys.productId))
    .where(
      and(
        isNull(groupBuys.deletedAt),
        gt(groupBuys.closesAt, from),
        lt(groupBuys.opensAt, to),
        isNull(products.deletedAt),
        eq(products.status, "active"),
      ),
    )
    .orderBy(asc(groupBuys.opensAt), asc(products.name))
    .limit(500);
  const sold = await soldIn(db, limited(rows.map(({ round }) => round)));
  return rows.map(({ round, product }) => ({
    product,
    round: present(round, sold),
  }));
}
