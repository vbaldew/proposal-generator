import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProposalRow } from "@/lib/proposals/types";
import { ProposalEditor } from "./proposal-editor";

export default async function EditProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: proposal } = await supabase
    .from("proposals")
    .select(
      "id, title, client_name, client_email, status, content, total_amount, currency, deposit_percent, slug",
    )
    .eq("id", id)
    .single<
      Pick<
        ProposalRow,
        | "id"
        | "title"
        | "client_name"
        | "client_email"
        | "status"
        | "content"
        | "total_amount"
        | "currency"
        | "deposit_percent"
        | "slug"
      >
    >();

  if (!proposal) {
    notFound();
  }

  return <ProposalEditor initialProposal={proposal} />;
}
