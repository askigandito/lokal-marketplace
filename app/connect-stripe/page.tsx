
"use client";

import { useState } from "react";

export default function ConnectStripePage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/stripe/connect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      window.location.assign(data.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect Stripe."
      );
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <div>
          <p className="text-sm font-medium text-gray-500">
            LOKAL MARKETPLACE
          </p>

          <h1 className="text-3xl font-bold mt-2">
            Connect with Stripe
          </h1>

          <p className="text-gray-500 mt-3">
            Connect your Stripe account to receive payments
            when buyers purchase your listings.
          </p>
        </div>

        <form onSubmit={handleConnect} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium mb-2"
            >
              Seller Email
            </label>

            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seller@example.com"
              className="w-full border rounded-lg px-4 py-3"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-black text-white py-3 font-medium disabled:opacity-50"
          >
            {loading ? "Connecting..." : "Connect with Stripe"}
          </button>
        </form>

        <p className="text-xs text-gray-500">
          Use the same email address associated with your
          LOKAL marketplace listings.
        </p>
      </div>
    </main>
  );
}
