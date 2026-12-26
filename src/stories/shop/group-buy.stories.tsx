/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Suspense } from "react";
import { expect, userEvent, within } from "storybook/test";
import DetailLayout from "@/app/(app)/(detail)/layout";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { saleAt, type SaleState } from "@/lib/commerce";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import About from "@/services/app/page/about";
import Calendar from "@/services/app/page/calendar";
import ProductDetail from "@/services/app/page/product-detail";
import { sampleStore } from "../fixtures";

const meta = {
  title: "쇼핑몰/공동구매",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/calendar" } },
    apiMock: { data: sampleStore },
  },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Month: Story = {
  name: "공구 달력",
  render: () => (
    <TopLevelLayout>
      <Calendar />
    </TopLevelLayout>
  ),
};
export const Creator: Story = {
  name: "크리에이터 소개",
  render: () => (
    <TopLevelLayout>
      <About />
    </TopLevelLayout>
  ),
};
const pick = (state: SaleState) =>
  sampleStore.products.find(
    (product) => saleAt(product.rounds, Date.now()).state === state,
  )!;
function Detail({ state }: { state: SaleState }) {
  return (
    <DetailLayout>
      <DetailScreen
        fallback="/products"
        title="상품"
        className="shop-product-screen"
      >
        <Suspense>
          <ProductDetail productId={pick(state).id} />
        </Suspense>
      </DetailScreen>
    </DetailLayout>
  );
}
export const Open: Story = {
  name: "열려 있는 상품",
  render: () => <Detail state="open" />,
};
export const Closed: Story = {
  name: "마감한 상품과 알림 신청",
  render: () => <Detail state="closed" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("판매 마감")).toBeVisible();
    await expect(
      canvas.queryByRole("button", {
        name: /담고 장바구니 보기|색상 선택|수량 선택/,
      }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: /알림 받기/ }));
    const form = within(document.body);
    const phone = await form.findByRole("textbox", { name: /휴대폰 번호/ });
    await userEvent.clear(phone);
    await userEvent.type(phone, "010-0000-0000");
    await userEvent.click(form.getByRole("checkbox"));
    await userEvent.click(
      form.getByRole("button", { name: /알림 신청하기|알림 신청 체험/ }),
    );
    await expect(
      await canvas.findByRole("button", { name: /알림 신청 취소/ }),
    ).toBeVisible();
  },
};
export const Soon: Story = {
  name: "열기 전 상품",
  render: () => <Detail state="soon" />,
};
