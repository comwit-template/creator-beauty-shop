"use server";
import { createAction } from "@/lib/utils";
import {
  storefrontRepository,
  catalogRepository,
  CommerceError,
} from "@/server/repository";
import {
  storefrontSchema,
  emptyStorefront,
  type StorefrontView,
} from "@/lib/storefront";
import {
  commerceAction,
  presentCategory,
  presentProduct,
} from "@/server/commerce";
import { config } from "@/server/config";
async function _find(): Promise<StorefrontView> {
  return commerceAction(async () => {
    const raw = await storefrontRepository.find();
    const content = raw
      ? storefrontSchema.parse(JSON.parse(raw))
      : emptyStorefront();
    const collections = await Promise.all(
      content.collections.map(async (section) => ({
        title: section.title,
        image: section.image,
        products: (
          await Promise.all(
            [...new Set(section.productIds)].map(async (id) => {
              try {
                return presentProduct(
                  await catalogRepository.findById(id, true),
                );
              } catch (error) {
                if (
                  error instanceof CommerceError &&
                  error.code === "NOT_FOUND"
                )
                  return null;
                throw error;
              }
            }),
          )
        ).filter((product) => product !== null),
      })),
    );
    const [week, past] = await Promise.all(
      (["week", "past"] as const).map((sale) =>
        catalogRepository.findAll(
          { search: "", status: "", sale },
          { page: 1, limit: 12 },
          true,
        ),
      ),
    );
    return {
      name: config.SHOP_NAME,
      creator: content.creator ?? null,
      week: week.items.map(presentProduct),
      past: past.items.map(presentProduct),
      asOf: Date.now(),
      banners: content.banners.filter((banner) => banner.enabled),
      collections: collections.filter((section) => section.products.length > 0),
      categories: (await catalogRepository.findCategories()).map(
        presentCategory,
      ),
    };
  });
}
export const find = createAction(_find);
