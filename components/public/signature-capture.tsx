"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SignatureCanvas from "react-signature-canvas";

export function SignatureCapture({ slug }: { slug: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"typed" | "drawn">("typed");
  const [signerName, setSignerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const canvasRef = useRef<SignatureCanvas>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!signerName.trim()) {
      setError("Please enter your name.");
      return;
    }

    let signatureData = signerName.trim();
    if (mode === "drawn") {
      if (!canvasRef.current || canvasRef.current.isEmpty()) {
        setError("Please draw your signature.");
        return;
      }
      signatureData = canvasRef.current.getTrimmedCanvas().toDataURL("image/png");
    }

    setSubmitting(true);
    const response = await fetch(`/api/proposals/${slug}/sign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        signerName: signerName.trim(),
        signatureType: mode,
        signatureData,
      }),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setSubmitting(false);
      setError(body.error ?? "Something went wrong. Please try again.");
      return;
    }

    router.refresh();
  }

  return (
    <section className="border-t border-neutral-200 py-10">
      <h2 className="mb-4 text-xl font-semibold text-neutral-900">
        Sign to accept
      </h2>

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setMode("typed")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${
            mode === "typed"
              ? "bg-neutral-900 text-white"
              : "border border-neutral-300 text-neutral-600"
          }`}
        >
          Type signature
        </button>
        <button
          type="button"
          onClick={() => setMode("drawn")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${
            mode === "drawn"
              ? "bg-neutral-900 text-white"
              : "border border-neutral-300 text-neutral-600"
          }`}
        >
          Draw signature
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-neutral-700">
            Your full name
          </label>
          <input
            className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
            value={signerName}
            onChange={(e) => setSignerName(e.target.value)}
            placeholder="Jane Doe"
          />
        </div>

        {mode === "typed" ? (
          signerName.trim() && (
            <div className="rounded-md border border-neutral-200 bg-neutral-50 px-4 py-6 text-center">
              <p
                className="text-3xl text-neutral-800"
                style={{ fontFamily: "'Brush Script MT', cursive" }}
              >
                {signerName}
              </p>
            </div>
          )
        ) : (
          <div className="rounded-md border border-neutral-300">
            <SignatureCanvas
              ref={canvasRef}
              penColor="black"
              canvasProps={{
                className: "w-full h-40",
              }}
            />
            <div className="border-t border-neutral-200 px-3 py-2 text-right">
              <button
                type="button"
                onClick={() => canvasRef.current?.clear()}
                className="text-xs text-neutral-500 hover:text-neutral-800"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-neutral-900 px-4 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {submitting ? "Signing..." : "Sign proposal"}
        </button>
      </form>
    </section>
  );
}
