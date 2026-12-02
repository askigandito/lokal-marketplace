
"use client";

import { useEffect, useState } from "react";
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
};

const categories = [
  "All",
  "Electronics",
  "Fashion",
  "Home & Living",
  "Sports",
  "Books",
  "Other",
];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);

export default function Home() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchListings() {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
      } else {
        setListings((data || []) as Listing[]);
      }

      setLoading(false);
    }

    fetchListings();
  }, []);

  const filteredListings = listings.filter((item) => {
    const matchesCategory =
      category === "All" ||
      item.category.toLowerCase() === category.toLowerCase();

    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="text-3xl font-black tracking-tight text-blue-600">
            LOKAL<span className="text-gray-900">.</span>
          </Link>

          <div className="hidden flex-1 justify-center md:flex">
            <div className="flex w-full max-w-xl items-center rounded-full bg-gray-100 px-5 py-3">
              <span className="mr-3 text-gray-400">⌕</span>
              <input
                type="text"
                placeholder="Search for anything..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <Link
            href="/create"
            className="rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            + Sell Item
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="mx-auto max-w-7xl px-6 py-14 md:py-20">
        <div className="rounded-3xl bg-blue-600 px-8 py-12 text-white md:px-16 md:py-16">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
            Community Marketplace
          </p>

          <h1 className="max-w-2xl text-4xl font-black leading-tight md:text-6xl">
            Find something good. Give things a new home.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-blue-100 md:text-lg">
            Discover great deals, explore unique finds, and connect with
            people in your community.
          </p>

          <Link
            href="/create"
            className="mt-8 inline-block rounded-full bg-white px-7 py-3 font-bold text-blue-600 transition hover:bg-blue-50"
          >
            Start Selling →
          </Link>
        </div>
      </section>

      {/* MOBILE SEARCH */}
      <section className="mx-auto max-w-7xl px-6 md:hidden">
        <input
          type="text"
          placeholder="Search for anything..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-full border bg-white px-5 py-4 text-sm outline-none focus:border-blue-500"
        />
      </section>

      {/* MARKETPLACE */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-sm font-semibold text-blue-600">
              EXPLORE MARKETPLACE
            </p>
            <h2 className="text-3xl font-bold tracking-tight">
              Discover great finds
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Find something you love at a great price.
            </p>
          </div>

          <span className="text-sm text-gray-500">
            {filteredListings.length} items found
          </span>
        </div>

        {/* CATEGORY TABS */}
        <div className="mb-8 flex gap-3 overflow-x-auto pb-3">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                category === item
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-600 hover:bg-blue-50"
              }`}
            >
              {item === "All" ? "All Items" : item}
            </button>
          ))}
        </div>

        {/* PRODUCT GRID */}
        {loading ? (
          <div className="py-20 text-center text-gray-500">
            Loading marketplace...
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-red-50 p-8 text-center text-red-600">
            Failed to load listings: {error}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-3xl border border-dashed bg-white px-6 py-20 text-center">
            <div className="mb-4 text-5xl">🛍️</div>
            <h3 className="text-xl font-bold">
              {search ? "No items found" : "Nothing here yet"}
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {search
                ? "Try another keyword or category."
                : "Be the first to share something with the community."}
            </p>

            <Link
              href="/create"
              className="mt-6 inline-block rounded-full bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Create First Listing
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredListings.map((item) => (
              <Link
                href={`/listing/${item.id}`}
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-square overflow-hidden bg-gray-100">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-5xl">
                      📦
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <p className="mb-2 text-xs font-medium text-blue-600">
                    {item.category}
                  </p>

                  <h3 className="line-clamp-2 font-semibold text-gray-900">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-lg font-bold text-gray-900">
                    {formatPrice(Number(item.price))}
                  </p>

                  <p className="mt-2 line-clamp-1 text-xs text-gray-400">
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="border-t bg-white px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-sm text-gray-500 md:flex-row">
          <p className="font-bold text-blue-600">LOKAL.</p>
          <p>Find something good. Give things a new home.</p>
          <p>© 2026 LOKAL Marketplace</p>
        </div>
      </footer>
    </main>
  );
}
