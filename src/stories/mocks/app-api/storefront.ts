import type { StorefrontAPI } from "@/services/app/api/storefront";
import { onSale } from "../commerce";
import { mockApi } from "../runtime";
export const storefront = {
  find: mockApi<StorefrontAPI["find"]>((db) => ({
    name: db.settings.name,
    creator: db.storefront.creator ?? null,
    week: onSale(db, "week"),
    past: onSale(db, "past"),
    asOf: Date.now(),
    banners: db.storefront.banners.filter((banner) => banner.enabled),
    categories: db.categories,
    collections: db.storefront.collections
      .map((section) => ({
        title: section.title,
        image: section.image,
        products: section.productIds.flatMap((id) =>
          db.products.filter(
            (product) => product.id === id && product.status === "active",
          ),
        ),
      }))
      .filter((section) => section.products.length > 0),
  })),
} satisfies StorefrontAPI;
