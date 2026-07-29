import { notFound } from "next/navigation";
import { getPublicProposalBySlug } from "@/lib/proposals/public";
import { ProposalSectionView } from "./proposal-sections";

export const dynamic = "force-dynamic";

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${amount} ${currency.toUpperCase()}`;
  }
}

const STATUS_LABEL: Record<string, string> = {
  published: "Awaiting your signature",
  signed: "Signed — awaiting payment",
  paid: "Signed and paid in full",
};

export default async function PublicProposalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const proposal = await getPublicProposalBySlug(slug);

  if (!proposal) {
    notFound();
  }

  const sortedSections = [...proposal.content].sort(
    (a, b) => a.order - b.order,
  );

  const total = proposal.total_amount ?? 0;
  const depositAmount = proposal.deposit_percent
    ? Math.round(total * (proposal.deposit_percent / 100) * 100) / 100
    : null;

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-6">
        {sortedSections.map((section) => (
          <ProposalSectionView
            key={section.id}
            section={section}
            currency={proposal.currency}
          />
        ))}

        <section className="py-10">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-500">
                {depositAmount ? "Deposit due now" : "Total due"}
              </span>
              <span className="text-2xl font-semibold text-neutral-900">
                {formatMoney(depositAmount ?? total, proposal.currency)}
              </span>
            </div>
            {depositAmount && (
              <p className="mt-1 text-sm text-neutral-500">
                {proposal.deposit_percent}% deposit of{" "}
                {formatMoney(total, proposal.currency)} total
              </p>
            )}
            <p className="mt-4 text-sm font-medium text-neutral-600">
              {STATUS_LABEL[proposal.status] ?? proposal.status}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
