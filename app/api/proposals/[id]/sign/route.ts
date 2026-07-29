import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";

const SignSchema = z.object({
  signerName: z.string().trim().min(1).max(200),
  signatureType: z.enum(["typed", "drawn"]),
  signatureData: z.string().min(1),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // The dynamic segment is named `id` to match its sibling routes
  // (Next.js requires the same param name at a given path position),
  // but the value passed here is the public proposal slug, not the
  // database id.
  const slug = (await params).id;

  const body = await request.json().catch(() => null);
  const parsed = SignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const supabase = createServiceClient();

  const { data: proposal } = await supabase
    .from("proposals")
    .select("id, status")
    .eq("slug", slug)
    .single();

  if (!proposal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (proposal.status !== "published") {
    return NextResponse.json(
      {
        error:
          proposal.status === "draft"
            ? "Not found"
            : "This proposal has already been signed.",
      },
      { status: proposal.status === "draft" ? 404 : 409 },
    );
  }

  const signerIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    null;

  const { error: insertError } = await supabase
    .from("proposal_signatures")
    .insert({
      proposal_id: proposal.id,
      signer_name: parsed.data.signerName,
      signature_type: parsed.data.signatureType,
      signature_data: parsed.data.signatureData,
      signer_ip: signerIp,
    });

  if (insertError) {
    console.error("Failed to record signature", insertError);
    return NextResponse.json(
      { error: "Failed to record signature" },
      { status: 500 },
    );
  }

  // Guard against a double-submit race: only flip status if it's still
  // "published" — if it already moved on, the signature row above is still
  // valid audit trail, we just don't clobber a newer status.
  await supabase
    .from("proposals")
    .update({ status: "signed" })
    .eq("id", proposal.id)
    .eq("status", "published");

  return NextResponse.json({ ok: true });
}
