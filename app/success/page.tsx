
import Link from "next/link";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";

type SuccessPageProps = {
  searchParams: Promise<{
    session_id?: string;
  }>;
};

export default async function SuccessPage({
  searchParams,
}: SuccessPageProps) {
  const { session_id } = await searchParams;

  let paymentConfirmed = false;
  let orderFound = false;

  if (session_id) {
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, seller_email, status")
      .eq("stripe_session_id", session_id)
      .maybeSingle();

    if (order) {
      orderFound = true;

      const { data: seller } = await supabaseAdmin
        .from("seller_accounts")
        .select("stripe_account_id")
        .eq("email", order.seller_email)
        .maybeSingle();

      if (seller?.stripe_account_id) {
        try {
          const session = await stripe.checkout.sessions.retrieve(
            session_id,
            {},
            {
              stripeAccount: seller.stripe_account_id,
            }
          );

          paymentConfirmed = session.payment_status === "paid";
        } catch (error) {
          console.error("Unable to verify payment:", error);
        }
      }
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border p-8 text-center">
        {paymentConfirmed ? (
          <>
            <h1 className="text-3xl font-bold text-green-600">
              Payment Successful!
            </h1>
            <p className="mt-4 text-gray-600">
              Your payment has been confirmed. Thank you for shopping
              with LOKAL.
            </p>
          </>
        ) : orderFound ? (
          <>
            <h1 className="text-3xl font-bold">
              Payment Processing
            </h1>
            <p className="mt-4 text-gray-600">
              Your order has been recorded. We are waiting for
              payment confirmation.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold">
              Order Not Found
            </h1>
            <p className="mt-4 text-gray-600">
              We could not find this order. Please return to LOKAL.
            </p>
          </>
        )}

        {session_id && (
          <p className="mt-4 break-all text-xs text-gray-400">
            Session ID: {session_id}
          </p>
        )}

        <Link
          href="/"
          className="mt-8 inline-block rounded-lg bg-black px-6 py-3 text-white"
        >
          Back to Marketplace
        </Link>
      </div>
    </main>
  );
}
