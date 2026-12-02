
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Please enter a valid email." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Verify that this seller has an existing listing
    const { data: listing, error: listingError } =
      await supabaseAdmin
        .from("listings")
        .select("id")
        .ilike("email", normalizedEmail)
        .limit(1)
        .maybeSingle();

    if (listingError) throw listingError;

    if (!listing) {
      return NextResponse.json(
        { error: "No listing found for this seller email." },
        { status: 404 }
      );
    }

    // Check existing seller account
    const { data: seller, error: sellerError } =
      await supabaseAdmin
        .from("seller_accounts")
        .select("*")
        .eq("email", normalizedEmail)
        .maybeSingle();

    if (sellerError) throw sellerError;

    let accountId = seller?.stripe_account_id;

    // Create a new connected account using Stripe Accounts v2
    if (!accountId) {
      const account = await stripe.v2.core.accounts.create({
        contact_email: normalizedEmail,
        display_name: normalizedEmail,
        dashboard: "full",
        identity: {
          country: "us",
          entity_type: "individual",
        },
        configuration: {
          merchant: {
            capabilities: {
              card_payments: {
                requested: true,
              },
            },
          },
        },
        defaults: {
          currency: "usd",
          responsibilities: {
            fees_collector: "stripe",
            losses_collector: "stripe",
          },
        },
      });

      accountId = account.id;

      const { error: saveError } = await supabaseAdmin
        .from("seller_accounts")
        .upsert(
          {
            email: normalizedEmail,
            stripe_account_id: accountId,
          },
          { onConflict: "email" }
        );

      if (saveError) throw saveError;
    }

    // Create a hosted onboarding link using Accounts v2
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl) {
      throw new Error("Missing NEXT_PUBLIC_APP_URL");
    }

    const accountLink =
      await stripe.v2.core.accountLinks.create({
        account: accountId,
        use_case: {
          type: "account_onboarding",
          account_onboarding: {
            refresh_url: `${appUrl}/connect-stripe?refresh=true`,
            return_url: `${appUrl}/connect-stripe?success=true`,
          },
        },
      });

    return NextResponse.json({
      url: accountLink.url,
    });
  } catch (error) {
    console.error("Stripe Connect error:", error);

    return NextResponse.json(
      { error: "Unable to connect Stripe account. Please try again." },
      { status: 500 }
    );
  }
}
