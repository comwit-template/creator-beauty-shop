import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import {
  imageSchema,
  entityId,
  type ProductView,
  type CategoryView,
} from "@/lib/commerce";
// Keep links inside this shop; reject protocol-relative and script URLs.
export const storefrontHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value),
    "쇼핑몰 내부 주소를 입력해주세요.",
  );
export const creatorSchema = z.object({
  name: z.string().trim().max(40).default(""),
  /** 큰 글씨로 나오는 한 문장. */
  headline: z.string().trim().max(80).default(""),
  text: z.string().trim().max(2000).default(""),
  image: imageSchema.optional(),
  /** 소개 화면에 이어지는 두 번째 사진. */
  second: imageSchema.optional(),
  links: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(30),
        url: z
          .string()
          .trim()
          .max(300)
          .regex(
            /^https:\/\/[^\s\\]+$/,
            "https:// 로 시작하는 주소를 적어 주세요.",
          ),
      }),
    )
    .max(8)
    .default([]),
});
export type Creator = z.infer<typeof creatorSchema>;
export const storefrontSchema = z.object({
  banners: z
    .array(
      z.object({
        image: imageSchema,
        alt: z.string().trim().min(1).max(160),
        href: storefrontHref,
        enabled: z.boolean(),
        /** 휴대폰에서 대신 나오는 세로 사진(4:5). 비우면 큰 사진을 잘라 쓴다. */
        phoneImage: imageSchema.optional(),
        /** 사진 위에 얹는 문구. 제목을 비우면 사진만 나온다(글자가 들어간 사진). */
        title: z.string().trim().max(60).optional(),
        text: z.string().trim().max(120).optional(),
        /** 사진 배경색. 문구 자리의 바탕을 여기에 맞춘다. */
        color: z
          .string()
          .regex(/^#[0-9a-f]{6}$/i)
          .optional(),
      }),
    )
    .max(12)
    .default([]),
  collections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        productIds: z.array(entityId).max(24),
        /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
        image: imageSchema.optional(),
      }),
    )
    .max(24)
    .default([]),
  /** 크리에이터 소개. 홈 아래와 소개 화면에 나온다. */
  creator: creatorSchema.optional(),
});
export type StorefrontInput = z.infer<typeof storefrontSchema>;
export type StorefrontView = {
  name: string;
  banners: StorefrontInput["banners"];
  collections: {
    title: string;
    image?: ImageAsset;
    products: ProductView[];
  }[];
  categories: CategoryView[];
  creator: Creator | null;
  /** 지금 열려 있거나 곧 여는 상품. 먼저 닫히는 순서다. */
  week: ProductView[];
  /** 최근에 마감한 상품. */
  past: ProductView[];
  asOf: number;
};
export const emptyStorefront = (): StorefrontInput => ({
  banners: [],
  collections: [],
});
