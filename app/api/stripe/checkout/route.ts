
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { listingId, buyerEmail } = await request.json();

    if (
      typeof listingId !== "string" ||
      typeof buyerEmail !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim())
    ) {
      return NextResponse.json(
        { error: "Please provide a valid listing and buyer email." },
        { status: 400 }
      );
    }

    const normalizedBuyerEmail = buyerEmail.trim().toLowerCase();

    // Retrieve listing
    const { data: listing, error: listingError } =
      await supabaseAdmin
        .from("listings")
        .select("*")
        .eq("id", listingId)
        .maybeSingle();

    if (listingError) throw listingError;

    if (!listing) {
      return NextResponse.json(
        { error: "Listing not found." },
        { status: 404 }
      );
    }

    if (listing.status !== "available") {
      return NextResponse.json(
        { error: "This listing is no longer available." },
        { status: 409 }
      );
    }

    // Convert USD to cents
    const amount = Math.round(Number(listing.price) * 100);

    if (!Number.isSafeInteger(amount) || amount < 50) {
      return NextResponse.json(
        { error: "The listing price must be at least $0.50 USD." },
        { status: 400 }
      );
    }

    // Calculate 10% platform fee
    const platformFee = Math.round(amount * 0.10);

    // Retrieve seller's connected account
    const normalizedSellerEmail = listing.email.trim().toLowerCase();

    const { data: seller, error: sellerError } =
      await supabaseAdmin
        .from("seller_accounts")
        .select(
          "stripe_account_id, charges_enabled, onboarding_complete"
        )
        .eq("email", normalizedSellerEmail)
        .maybeSingle();

    if (sellerError) throw sellerError;

    if (!seller?.stripe_account_id) {
      return NextResponse.json(
        { error: "Seller has not connected a Stripe account." },
        { status: 400 }
      );
    }

    if (!seller.onboarding_complete || !seller.charges_enabled) {
      return NextResponse.json(
        { error: "Seller has not completed Stripe onboarding." },
        { status: 409 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl) {
      throw new Error("Missing NEXT_PUBLIC_APP_URL");
    }

    // Create Checkout Session as a direct charge
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",

        customer_email: normalizedBuyerEmail,

        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amount,
              product_data: {
                name: listing.title,
              },
            },
          },
        ],

        payment_intent_data: {
          application_fee_amount: platformFee,
          metadata: {
            listing_id: listing.id,
            seller_email: normalizedSellerEmail,
            buyer_email: normalizedBuyerEmail,
          },
        },

        metadata: {
          listing_id: listing.id,
          seller_email: normalizedSellerEmail,
          buyer_email: normalizedBuyerEmail,
        },

        success_url:
          `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}`,

        cancel_url:
          `${appUrl}/listing/${listing.id}?checkout=cancelled`,
      },
      {
        stripeAccount: seller.stripe_account_id,
      }
    );

    // Save pending order
    const { error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        listing_id: listing.id,
        seller_email: normalizedSellerEmail,
        buyer_email: normalizedBuyerEmail,
        stripe_session_id: session.id,
        amount,
        platform_fee: platformFee,
        currency: "usd",
        status: "pending",
      });

    if (orderError) throw orderError;

    return NextResponse.json({
      url: session.url,
    });
  } catch (error) {
    console.error("Stripe Checkout error:", error);

    return NextResponse.json(
      { error: "Unable to create checkout session." },
      { status: 500 }
    );
  }
}
