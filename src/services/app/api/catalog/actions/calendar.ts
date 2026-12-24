"use server";
import { createAction } from "@/lib/utils";
import type * as Types from "../types";
import { z } from "zod";
import { addDays, fromKst } from "@/lib/kst";
import { commerceAction } from "@/server/commerce";
import { groupBuyRepository } from "@/server/repository";
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const range = z
  .object({ from: day, to: day })
  .refine(({ from, to }) => from <= to && to <= addDays(from, 62));
async function _calendar(
  request: Types.CalendarRange,
): Promise<Types.CalendarEntry[]> {
  return commerceAction(async () => {
    const { from, to } = range.parse(request);
    const rows = await groupBuyRepository.findBetween(
      fromKst(from),
      fromKst(addDays(to, 1)),
    );
    return rows.map(({ product, round }) => ({
      productId: product.id,
      name: product.name,
      image: JSON.parse(product.images)[0] ?? null,
      round,
    }));
  });
}
export const calendar = createAction(_calendar);
