import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { ProposalRow, ProposalStatus } from "@/lib/proposals/types";

const STATUS_STYLES: Record<ProposalStatus, string> = {
  draft: "bg-neutral-100 text-neutral-600",
  published: "bg-blue-50 text-blue-700",
  signed: "bg-amber-50 text-amber-700",
  paid: "bg-green-50 text-green-700",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: proposals } = await supabase
    .from("proposals")
    .select(
      "id, slug, title, client_name, status, total_amount, currency, updated_at",
    )
    .order("updated_at", { ascending: false })
    .returns<
      Pick<
        ProposalRow,
        | "id"
        | "slug"
        | "title"
        | "client_name"
        | "status"
        | "total_amount"
        | "currency"
        | "updated_at"
      >[]
    >();

  const items = proposals ?? [];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-neutral-900">
          Your proposals
        </h1>
        <Link
          href="/dashboard/proposals/new"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Create new proposal
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 py-16 text-center">
          <p className="text-neutral-500">
            You haven&apos;t created any proposals yet.
          </p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
          {items.map((proposal) => (
            <li key={proposal.id}>
              <Link
                href={`/dashboard/proposals/${proposal.id}/edit`}
                className="flex items-center justify-between px-6 py-4 hover:bg-neutral-50"
              >
                <div>
                  <p className="font-medium text-neutral-900">
                    {proposal.title}
                  </p>
                  {proposal.client_name && (
                    <p className="text-sm text-neutral-500">
                      {proposal.client_name}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${STATUS_STYLES[proposal.status]}`}
                >
                  {proposal.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
