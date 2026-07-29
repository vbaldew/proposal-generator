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
