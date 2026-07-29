"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// After a successful Stripe Checkout redirect, the webhook that flips the
// proposal to "paid" may lag the browser's return by a second or two.
// Poll briefly and refresh the (server-rendered) page once it lands.
export function PaymentStatusPoller({
  slug,
  currentStatus,
}: {
  slug: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentReturn = searchParams.get("payment");

  useEffect(() => {
    if (paymentReturn !== "success" || currentStatus === "paid") return;

    let cancelled = false;
    let attempts = 0;

    const interval = setInterval(async () => {
      attempts += 1;
      const response = await fetch(`/api/proposals/${slug}/status`);
      if (cancelled) return;

      if (response.ok) {
        const { status } = await response.json();
        if (status === "paid") {
          clearInterval(interval);
          router.refresh();
          return;
        }
      }

      if (attempts >= 20) clearInterval(interval);
    }, 1500);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [paymentReturn, currentStatus, slug, router]);

  return null;
}
