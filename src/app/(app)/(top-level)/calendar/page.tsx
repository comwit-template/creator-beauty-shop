import type { Metadata } from "next";
import Calendar from "@/services/app/page/calendar";
import { storefrontText } from "@/lib/ui-text";

export const metadata: Metadata = {
  title: storefrontText.pages.calendar,
  description: "상품마다 여는 날과 마감, 보내는 날을 달력에서 봐요.",
};
export default function Page() {
  return <Calendar />;
}
