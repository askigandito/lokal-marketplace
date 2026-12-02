
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing webhook signature or secret." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    const body = await request.text();

    event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error("Webhook signature verification failed:", error);

    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        // Only process sessions belonging to our own orders.
        const { data: order, error: orderError } =
          await supabaseAdmin
            .from("orders")
            .select("*")
            .eq("stripe_session_id", session.id)
            .maybeSingle();

        if (orderError) throw orderError;

        // Ignore events that do not belong to LOKAL.
        if (!order) break;

        // Verify that the event came from this order's seller account.
        const { data: seller, error: sellerError } =
          await supabaseAdmin
            .from("seller_accounts")
            .select("stripe_account_id")
            .eq("email", order.seller_email)
            .maybeSingle();

        if (sellerError) throw sellerError;

        if (!seller || seller.stripe_account_id !== event.account) {
          break;
        }

        // Update the order only once.
        if (order.status !== "paid") {
          const { error: updateOrderError } =
            await supabaseAdmin
              .from("orders")
              .update({
                status: "paid",
                payment_intent_id:
                  typeof session.payment_intent === "string"
                    ? session.payment_intent
                    : null,
              })
              .eq("id", order.id);

          if (updateOrderError) throw updateOrderError;
        }

        // Mark the purchased listing as sold.
        const { error: listingError } = await supabaseAdmin
          .from("listings")
          .update({ status: "sold" })
          .eq("id", order.listing_id);

        if (listingError) throw listingError;

        break;
      }

      case "account.updated": {
        const account = event.data.object as Stripe.Account;

        // Only update accounts already registered in LOKAL.
        const { data: seller, error: sellerError } =
          await supabaseAdmin
            .from("seller_accounts")
            .select("stripe_account_id")
            .eq("stripe_account_id", account.id)
            .maybeSingle();

        if (sellerError) throw sellerError;

        // Ignore accounts belonging to other platform users.
        if (!seller) break;

        const { error: updateSellerError } =
          await supabaseAdmin
            .from("seller_accounts")
            .update({
              charges_enabled: account.charges_enabled,
              payouts_enabled: account.payouts_enabled,
              onboarding_complete:
                account.charges_enabled && account.payouts_enabled,
              updated_at: new Date().toISOString(),
            })
            .eq("stripe_account_id", account.id);

        if (updateSellerError) throw updateSellerError;

        break;
      }

      default:
        // Acknowledge events that LOKAL does not process.
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
