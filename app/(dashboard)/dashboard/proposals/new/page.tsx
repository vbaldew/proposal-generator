"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const PROGRESS_MESSAGES = [
  "Reading your description...",
  "Drafting the introduction...",
  "Scoping out deliverables...",
  "Building a realistic timeline...",
  "Working out pricing...",
  "Writing the terms...",
  "Polishing the final draft...",
];

export default function NewProposalPage() {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"idle" | "generating" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const messageIndex = Math.min(
    Math.floor(elapsedSeconds / 8),
    PROGRESS_MESSAGES.length - 1,
  );
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status !== "generating") return;
    intervalRef.current = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setElapsedSeconds(0);
    setStatus("generating");
    setErrorMessage("");

    const response = await fetch("/api/proposals/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setStatus("error");
      setErrorMessage(body.error ?? "Something went wrong. Please try again.");
      return;
    }

    const { id } = await response.json();
    router.push(`/dashboard/proposals/${id}/edit`);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold text-neutral-900">
        New proposal
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        Describe the project in a paragraph or two — who it&apos;s for, what
        you&apos;ll deliver, and any budget or timeline you have in mind.
        We&apos;ll draft a full proposal you can edit before sending.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          minLength={10}
          rows={8}
          disabled={status === "generating"}
          placeholder="A 6-week brand identity + website redesign for a local bakery chain (3 locations), including logo refresh, a 5-page marketing site, and photography direction. Budget around $8,000-10,000."
          className="block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none disabled:bg-neutral-50"
        />

        {status === "error" && (
          <p className="text-sm text-red-600">{errorMessage}</p>
        )}

        <button
          type="submit"
          disabled={status === "generating"}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {status === "generating" ? "Generating..." : "Generate draft"}
        </button>

        {status === "generating" && (
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex items-center gap-3">
              <span className="h-4 w-4 flex-none animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
              <p className="text-sm text-neutral-700">
                {PROGRESS_MESSAGES[messageIndex]}{" "}
                <span className="tabular-nums text-neutral-400">
                  ({elapsedSeconds}s)
                </span>
              </p>
            </div>
            <p className="mt-2 text-xs text-neutral-500">
              We use our highest-quality model to write these, so a full
              draft typically takes 30–90 seconds. Please don&apos;t close
              this tab.
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
