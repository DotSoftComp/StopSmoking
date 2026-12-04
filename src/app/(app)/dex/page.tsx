"use client";

import { Suspense } from "react";
import { DexScreen } from "@/features/dex/DexScreen";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DexScreen />
    </Suspense>
  );
}
