"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { HomeContent } from "./content";
export default function Home() {
  return (
    <AppScreen>
      <Suspense
        fallback={
          <div className="mg-cover" data-empty role="status">
            <span className="sr-only">상품을 불러오는 중…</span>
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </AppScreen>
  );
}
