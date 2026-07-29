import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  generateProposalDraft,
  suggestedTotalFromSections,
} from "@/lib/anthropic/generate";

const RequestSchema = z.object({
  description: z.string().trim().min(10).max(4000),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;

  if (!claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let content;
  try {
    content = await generateProposalDraft(parsed.data.description);
  } catch (error) {
    console.error("Proposal generation failed", error);
    return NextResponse.json(
      { error: "Failed to generate proposal draft" },
      { status: 502 },
    );
  }

  const cover = content.find((s) => s.type === "cover");
  const title =
    (cover?.type === "cover" && cover.content.projectTitle) ||
    "Untitled Proposal";

  const { data: proposal, error: insertError } = await supabase
    .from("proposals")
    .insert({
      user_id: claims.sub,
      title,
      content,
      total_amount: suggestedTotalFromSections(content),
      currency: "usd",
      ai_generation_prompt: parsed.data.description,
    })
    .select("id")
    .single();

  if (insertError || !proposal) {
    console.error("Failed to save generated proposal", insertError);
    return NextResponse.json(
      { error: "Failed to save proposal" },
      { status: 500 },
    );
  }

  return NextResponse.json({ id: proposal.id }, { status: 201 });
}
