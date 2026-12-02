
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  email: string;
  category: string;
  image_url: string | null;
  created_at: string;
  status: string;
};

export default function ListingDetail() {
  const params = useParams();
  const id = params.id as string;

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");

  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState("");

  useEffect(() => {
    async function fetchListing() {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        setStatus("Listing not found.");
      } else {
        setListing(data as Listing);
      }

      setLoading(false);
    }

    if (id) fetchListing();
  }, [id]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    setStatus("");

    if (!listing) return;

    setSending(true);

    const { error } = await supabase.from("messages").insert({
      listing_id: listing.id,
      buyer_name: buyerName.trim(),
      buyer_email: buyerEmail.trim(),
      message: message.trim(),
    });

    if (error) {
      setStatus("Failed to send message: " + error.message);
    } else {
      setStatus("Message sent successfully!");
      setBuyerName("");
      setBuyerEmail("");
      setMessage("");
    }

    setSending(false);
  }

  async function startCheckout(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutStatus("");

    if (!listing) return;

    setCheckoutLoading(true);

    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          listingId: listing.id,
          buyerEmail: checkoutEmail.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to start checkout.");
      }

      if (!data.url) {
        throw new Error("Stripe Checkout URL was not returned.");
      }

      window.location.href = data.url;
    } catch (error) {
      setCheckoutStatus(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
      setCheckoutLoading(false);
    }
  }

  const price = listing
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(listing.price))
    : "";

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-10 text-center text-gray-900">
        Loading listing...
      </main>
    );
  }

  if (!listing) {
    return (
      <main className="min-h-screen bg-gray-50 p-10 text-center text-gray-900">
        <h1 className="text-2xl font-bold">Listing not found</h1>
        <Link href="/" className="mt-5 inline-block text-blue-600">
          Back to Marketplace
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="font-semibold text-blue-600">
          ← Back to Marketplace
        </Link>

        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
            {listing.image_url ? (
              <img
                src={listing.image_url}
                alt={listing.title}
                className="aspect-square w-full object-cover"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center text-7xl">
                📦
              </div>
            )}
          </div>

          <div>
            <p className="font-semibold uppercase tracking-widest text-blue-600">
              {listing.category}
            </p>

            <h1 className="mt-3 text-4xl font-black">
              {listing.title}
            </h1>

            <p className="mt-5 text-3xl font-bold text-blue-600">
              {price}
            </p>

            <div className="my-8 border-t border-gray-200" />

            <h2 className="text-xl font-bold">Description</h2>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed text-gray-600">
              {listing.description}
            </p>

            <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Seller contact</p>
              <p className="mt-1 font-semibold">{listing.email}</p>
            </div>

            {listing.status === "available" ? (
              <div className="mt-8 rounded-3xl border bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold">Buy this item</h2>
                <p className="mt-2 text-sm text-gray-500">
                  Enter your email to continue to secure Stripe Checkout.
                </p>

                <form onSubmit={startCheckout} className="mt-5 space-y-4">
                  <input
                    required
                    type="email"
                    maxLength={254}
                    value={checkoutEmail}
                    onChange={(e) => setCheckoutEmail(e.target.value)}
                    placeholder="Your email"
                    className="w-full rounded-xl border bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400"
                  />

                  {checkoutStatus && (
                    <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                      {checkoutStatus}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={checkoutLoading}
                    className="w-full rounded-full bg-blue-600 py-4 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {checkoutLoading ? "Connecting to Stripe..." : "Buy Now →"}
                  </button>
                </form>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl bg-gray-200 p-5 text-center font-bold text-gray-600">
                This item has been sold or is unavailable.
              </div>
            )}

            <div className="mt-8 rounded-3xl border bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Message Seller</h2>
              <p className="mt-2 text-sm text-gray-500">
                Interested in this item? Send the seller a message.
              </p>

              <form onSubmit={sendMessage} className="mt-6 space-y-4">
                <input
                  required
                  maxLength={100}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400"
                />

                <input
                  required
                  type="email"
                  maxLength={254}
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="Your email"
                  className="w-full rounded-xl border bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400"
                />

                <textarea
                  required
                  maxLength={2000}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hi! Is this item still available?"
                  className="w-full rounded-xl border bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400"
                />

                {status && (
                  <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
                    {status}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full rounded-full bg-blue-600 py-4 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send Message →"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
