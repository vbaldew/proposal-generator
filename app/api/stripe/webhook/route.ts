import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe/client";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (error) {
    console.error("Stripe webhook signature verification failed", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const proposalId = session.metadata?.proposal_id;
    const supabase = createServiceClient();

    const { data: payment } = await supabase
      .from("proposal_payments")
      .update({
        status: "succeeded",
        stripe_payment_intent_id:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
      })
      .eq("stripe_checkout_session_id", session.id)
      .select("proposal_id")
      .single();

    const resolvedProposalId = payment?.proposal_id ?? proposalId;
    if (resolvedProposalId) {
      await supabase
        .from("proposals")
        .update({ status: "paid" })
        .eq("id", resolvedProposalId)
        .neq("status", "paid");
    }
  }

  return NextResponse.json({ received: true });
}
