import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ProposalSectionsSchema } from "@/lib/proposals/schema";

const PatchSchema = z.object({
  title: z.string().trim().min(1).optional(),
  client_name: z.string().trim().nullable().optional(),
  client_email: z.string().trim().email().nullable().optional(),
  content: ProposalSectionsSchema.optional(),
  total_amount: z.number().nonnegative().nullable().optional(),
  currency: z.string().trim().min(1).optional(),
  deposit_percent: z.number().min(0).max(100).nullable().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: proposal, error } = await supabase
    .from("proposals")
    .select(
      "id, title, client_name, client_email, status, content, total_amount, currency, deposit_percent, slug",
    )
    .eq("id", id)
    .single();

  if (error || !proposal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ proposal });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { data: proposal, error } = await supabase
    .from("proposals")
    .update(parsed.data)
    .eq("id", id)
    .select(
      "id, title, client_name, client_email, status, content, total_amount, currency, deposit_percent, slug",
    )
    .single();

  if (error || !proposal) {
    return NextResponse.json(
      { error: "Not found or update failed" },
      { status: 404 },
    );
  }

  return NextResponse.json({ proposal });
}
