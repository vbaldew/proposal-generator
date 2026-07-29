import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // Named `id` to match sibling routes; the value is the public slug.
  const slug = (await params).id;
  const supabase = createServiceClient();

  const { data: proposal } = await supabase
    .from("proposals")
    .select("status")
    .eq("slug", slug)
    .single();

  if (!proposal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ status: proposal.status });
}
