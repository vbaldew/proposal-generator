import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // Named `id` to match sibling routes (Next.js requires a shared dynamic
  // segment name at this path position) — the value is the public slug.
  const slug = (await params).id;
  const supabase = createServiceClient();

  const { data: proposal } = await supabase
    .from("proposals")
    .select("id, slug, title, status, total_amount, currency, deposit_percent")
    .eq("slug", slug)
    .single();

  if (!proposal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (proposal.status === "draft") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (proposal.status === "published") {
    return NextResponse.json(
      { error: "Please sign the proposal before paying." },
      { status: 409 },
    );
  }

  if (proposal.status === "paid") {
    return NextResponse.json(
      { error: "This proposal has already been paid." },
      { status: 409 },
    );
  }

  if (proposal.total_amount == null || proposal.total_amount <= 0) {
    return NextResponse.json(
      { error: "This proposal has no amount to charge." },
      { status: 400 },
    );
  }

  const paymentType = proposal.deposit_percent ? "deposit" : "full";
  const amount = proposal.deposit_percent
    ? Math.round(
        proposal.total_amount * (proposal.deposit_percent / 100) * 100,
      ) / 100
    : proposal.total_amount;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: proposal.currency,
          product_data: {
            name:
              paymentType === "deposit"
                ? `${proposal.title} (deposit)`
                : proposal.title,
          },
          unit_amount: Math.round(amount * 100),
        },
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/p/${proposal.slug}?payment=success`,
    cancel_url: `${siteUrl}/p/${proposal.slug}?payment=cancelled`,
    metadata: { proposal_id: proposal.id, payment_type: paymentType },
  });

  const { error: insertError } = await supabase
    .from("proposal_payments")
    .insert({
      proposal_id: proposal.id,
      stripe_checkout_session_id: session.id,
      amount,
      currency: proposal.currency,
      payment_type: paymentType,
      status: "pending",
    });

  if (insertError) {
    console.error("Failed to record pending payment", insertError);
    return NextResponse.json(
      { error: "Failed to start checkout" },
      { status: 500 },
    );
  }

  return NextResponse.json({ url: session.url });
}
