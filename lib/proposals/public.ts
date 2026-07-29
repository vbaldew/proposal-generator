import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import type { ProposalRow } from "@/lib/proposals/types";

export type PublicProposal = Pick<
  ProposalRow,
  | "id"
  | "slug"
  | "title"
  | "client_name"
  | "client_email"
  | "status"
  | "content"
  | "total_amount"
  | "currency"
  | "deposit_percent"
>;

// Used by the public /p/[slug] page and by the public sign/checkout/status
// API routes. Always goes through the service-role client since the client
// visiting these pages has no Supabase session at all.
export async function getPublicProposalBySlug(
  slug: string,
): Promise<PublicProposal | null> {
  const supabase = createServiceClient();

  const { data: proposal } = await supabase
    .from("proposals")
    .select(
      "id, slug, title, client_name, client_email, status, content, total_amount, currency, deposit_percent",
    )
    .eq("slug", slug)
    .neq("status", "draft")
    .single<PublicProposal>();

  return proposal ?? null;
}

export interface PublicSignature {
  signer_name: string;
  signature_type: "typed" | "drawn";
  signature_data: string;
  signed_at: string;
}

export async function getProposalSignature(
  proposalId: string,
): Promise<PublicSignature | null> {
  const supabase = createServiceClient();

  const { data: signature } = await supabase
    .from("proposal_signatures")
    .select("signer_name, signature_type, signature_data, signed_at")
    .eq("proposal_id", proposalId)
    .order("signed_at", { ascending: false })
    .limit(1)
    .maybeSingle<PublicSignature>();

  return signature ?? null;
}
