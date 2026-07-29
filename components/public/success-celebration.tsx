"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import confetti from "canvas-confetti";

function fireConfetti() {
  const colors = [
    "#22c55e",
    "#3b82f6",
    "#f59e0b",
    "#ef4444",
    "#a855f7",
    "#ec4899",
    "#06b6d4",
    "#eab308",
  ];

  confetti({
    particleCount: 90,
    spread: 70,
    origin: { x: 0.2, y: 0.6 },
    colors,
  });
  confetti({
    particleCount: 90,
    spread: 70,
    origin: { x: 0.8, y: 0.6 },
    colors,
  });
  confetti({
    particleCount: 120,
    spread: 100,
    origin: { x: 0.5, y: 0.5 },
    startVelocity: 45,
    colors,
  });
}

export function SuccessCelebration() {
  const searchParams = useSearchParams();
  const justPaid = searchParams.get("payment") === "success";

  useEffect(() => {
    if (justPaid) fireConfetti();
  }, [justPaid]);

  return (
    <div className="flex flex-col items-center">
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 ${
          justPaid ? "animate-pop-in" : ""
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-8 w-8"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <p className="mt-4 text-lg font-medium text-neutral-900">
        Payment received — thank you!
      </p>
    </div>
  );
}
