"use client";

import { useState } from "react";

export function PaymentPrompt({
  slug,
  label,
}: {
  slug: string;
  label: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handlePay() {
    setSubmitting(true);
    setError("");

    const response = await fetch(`/api/proposals/${slug}/checkout`, {
      method: "POST",
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setSubmitting(false);
      setError(body.error ?? "Something went wrong. Please try again.");
      return;
    }

    const { url } = await response.json();
    window.location.href = url;
  }

  return (
    <section className="border-t border-neutral-200 py-10">
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <button
        onClick={handlePay}
        disabled={submitting}
        className="w-full rounded-md bg-neutral-900 px-4 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {submitting ? "Redirecting to secure checkout..." : label}
      </button>
      <p className="mt-2 text-center text-xs text-neutral-400">
        Payments are securely processed by Stripe.
      </p>
    </section>
  );
}
