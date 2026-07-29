import { notFound } from "next/navigation";
import {
  getProposalSignature,
  getPublicProposalBySlug,
} from "@/lib/proposals/public";
import { ProposalSectionView } from "./proposal-sections";
import { SignatureCapture } from "@/components/public/signature-capture";
import { PaymentPrompt } from "@/components/public/payment-prompt";
import { PaymentStatusPoller } from "@/components/public/payment-status-poller";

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

  const signature =
    proposal.status !== "published"
      ? await getProposalSignature(proposal.id)
      : null;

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

        {proposal.status === "published" && proposal.slug && (
          <SignatureCapture slug={proposal.slug} />
        )}

        {signature && (
          <section className="border-t border-neutral-200 py-10">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6">
              <p className="text-sm font-medium text-neutral-500">
                Signed by
              </p>
              {signature.signature_type === "drawn" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={signature.signature_data}
                  alt={`Signature of ${signature.signer_name}`}
                  className="mt-2 h-20"
                />
              ) : (
                <p
                  className="mt-2 text-3xl text-neutral-800"
                  style={{ fontFamily: "'Brush Script MT', cursive" }}
                >
                  {signature.signature_data}
                </p>
              )}
              <p className="mt-2 text-sm text-neutral-600">
                {signature.signer_name} &middot;{" "}
                {new Date(signature.signed_at).toLocaleString()}
              </p>
            </div>
          </section>
        )}

        {proposal.status === "signed" && proposal.slug && (
          <PaymentPrompt
            slug={proposal.slug}
            label={`Pay ${depositAmount ? "deposit" : "in full"} — ${formatMoney(
              depositAmount ?? total,
              proposal.currency,
            )}`}
          />
        )}

        {proposal.status === "paid" && (
          <section className="border-t border-neutral-200 py-10 text-center">
            <p className="text-lg font-medium text-neutral-900">
              Payment received — thank you!
            </p>
          </section>
        )}
      </div>

      {proposal.slug && (
        <PaymentStatusPoller
          slug={proposal.slug}
          currentStatus={proposal.status}
        />
      )}
    </div>
  );
}
