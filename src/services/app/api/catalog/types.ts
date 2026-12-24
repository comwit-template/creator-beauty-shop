import type * as Types from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type * from "@/lib/commerce";
/** 한국 날짜 'YYYY-MM-DD'. 두 날을 모두 넣는다. */
export type CalendarRange = { from: string; to: string };
export interface CatalogAPI {
  findAll(
    filter: Types.ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<Types.ProductView>>;
  /** 없는·비공개·잘못된 id 는 null. 상세 query 는 null 을 not-found 로 그린다. */
  find(id: string): Promise<Types.ProductView | null>;
  categories(): Promise<Types.CategoryView[]>;
  /** 기간에 걸치는 공동구매 회차. 여는 순서다. */
  calendar(range: CalendarRange): Promise<Types.CalendarEntry[]>;
}
