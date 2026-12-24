import type { ImageAsset } from "@/lib/image";
import type { Address, SkuOption } from "./index";
import type { RoundView } from "./group-buy";
import type { ProductDetail } from "./product-detail";
export type SkuView = {
  id: string;
  code: string;
  options: SkuOption[];
  optionLabel: string;
  price: number;
  priceLabel: string;
  onHand: number;
  reserved: number;
  available: number;
  active: boolean;
};
export type ProductView = {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string | null;
  status: "draft" | "active" | "archived";
  statusLabel: string;
  images: ImageAsset[];
  detail: ProductDetail;
  skus: SkuView[];
  /** 공동구매 일정. 비어 있으면 늘 파는 상품이다. */
  rounds: RoundView[];
  /** 이 내용을 만든 시각. 화면이 처음 그릴 때 서버와 같은 때를 기준으로 삼는다. */
  asOf: number;
  /** 다음에 열 때 알려 달라고 신청한 사람 수. 관리자에게만 준다. */
  waiting?: number;
  priceLabel: string;
  createdLabel: string;
};
export type OrderSummary = {
  displayNumber?: string;
  id: string;
  number: string;
  customerEmail: string;
  status: string;
  statusLabel: string;
  paymentStatus: string;
  paymentLabel: string;
  fulfillmentStatus: string;
  fulfillmentLabel: string;
  total: number;
  totalLabel: string;
  createdLabel: string;
  expiresLabel: string;
};
export type PaymentView = {
  displayOrderNumber?: string;
  id: string;
  orderId: string;
  providerOrderId: string;
  status: string;
  statusLabel: string;
  amount: number;
  amountLabel: string;
  refundedAmount: number;
  refundedLabel: string;
  refundableAmount: number;
  mode: "test" | "live";
  method: string;
  receiptUrl: string | null;
  lastError: string | null;
  pendingRefundId: string | null;
  createdLabel: string;
};
export type OrderView = OrderSummary & {
  subtotalLabel: string;
  shippingFee: number;
  shippingLabel: string;
  address: Address;
  items: {
    id: string;
    skuId: string;
    name: string;
    skuCode: string;
    optionLabel: string;
    unitPrice: number;
    priceLabel: string;
    quantity: number;
    refundedQuantity: number;
    refundableQuantity: number;
    image: ImageAsset | null;
    /** 공동구매 상품을 보내는 날(한국 날짜). */
    shipsOn?: string | null;
  }[];
  payment: PaymentView | null;
  refunds: {
    id: string;
    status: string;
    statusLabel: string;
    amountLabel: string;
    reason: string;
    restock: boolean;
    createdLabel: string;
  }[];
  shipment: {
    carrier: string;
    trackingNumber: string;
    statusLabel: string;
  } | null;
  history: { id: string; action: string; createdLabel: string }[];
};
export type InventoryView = SkuView & {
  productName: string;
  productId: string;
};
export type CategoryView = {
  id: string;
  name: string;
  slug: string;
  image: ImageAsset | null;
};
export type MovementView = {
  id: string;
  quantity: number;
  kindLabel: string;
  reason: string;
  createdLabel: string;
};
export type DashboardView = {
  products: number;
  orders: number;
  grossLabel: string;
  netLabel: string;
  refundedLabel: string;
  lowStock: number;
  needsReview: number;
  recent: OrderSummary[];
};
export type CustomerView = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdLabel: string;
};
export type SettingsView = {
  shippingFeeLabel?: string;
  freeShippingThresholdLabel?: string;
  name: string;
  mode: "test" | "live";
  shippingFee: number;
  freeShippingThreshold: number;
  reservationMinutes: number;
  paymentReady: boolean;
  notificationReady: boolean;
  notificationChannel: "sms" | "alimtalk";
  databaseReady: boolean;
  storageReady: boolean;
  appUrl: string | null;
};
export type CartView = {
  items: {
    skuId: string;
    productId: string;
    image: ImageAsset | null;
    name: string;
    optionLabel: string;
    quantity: number;
    available: number;
    unitPrice: number;
    priceLabel: string;
    purchasable: boolean;
    rounds: RoundView[];
    /** 지금 담을 수 있는 가장 많은 수. 재고와 공구 수량 한도 가운데 작은 쪽이다. */
    limit: number;
  }[];
  asOf: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  totalLabel: string;
};
export type CheckoutView = {
  id: string;
  orderId: string;
  orderName: string;
  amount: number;
  clientKey: string;
  customerKey: string;
  customerEmail: string;
  successUrl: string;
  failUrl: string;
  mode: "test" | "live";
};

export type NotificationView = {
  id: string;
  orderNumber: string;
  eventLabel: string;
  channelLabel: string;
  recipientLabel: string;
  preview: string;
  status: string;
  statusLabel: string;
  errorLabel: string | null;
  attempts: number;
  createdLabel: string;
  canRetry: boolean;
  canReconcile: boolean;
};
