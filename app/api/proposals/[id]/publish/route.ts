import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: existing, error: fetchError } = await supabase
    .from("proposals")
    .select("id, status, slug, total_amount")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Already published (or further along) — publishing again is a no-op,
  // just hand back the existing link rather than minting a new slug.
  if (existing.status !== "draft") {
    return NextResponse.json({ slug: existing.slug });
  }

  if (existing.total_amount == null) {
    return NextResponse.json(
      { error: "Set a total amount before publishing." },
      { status: 400 },
    );
  }

  const slug = nanoid(12);

  const { data: proposal, error: updateError } = await supabase
    .from("proposals")
    .update({
      slug,
      status: "published",
      published_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("slug")
    .single();

  if (updateError || !proposal) {
    return NextResponse.json(
      { error: "Failed to publish proposal" },
      { status: 500 },
    );
  }

  return NextResponse.json({ slug: proposal.slug });
}
