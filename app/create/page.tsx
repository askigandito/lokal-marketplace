
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function CreateListing() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload JPG, PNG, or WEBP images only.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be under 5 MB.");
      return;
    }

    setError("");
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!image) {
      setError("Please upload a product photo.");
      return;
    }

    if (!title.trim() || !description.trim() || !email.trim() || !price) {
      setError("Please complete all required fields.");
      return;
    }

    if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      setError("Please enter a valid price.");
      return;
    }

    setLoading(true);

    try {
      const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("listing-images")
        .upload(filePath, image, {
          contentType: image.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: imageData } = supabase.storage
        .from("listing-images")
        .getPublicUrl(filePath);

      const { data, error: insertError } = await supabase
        .from("listings")
        .insert({
          title: title.trim(),
          description: description.trim(),
          price: Number(price),
          email: email.trim(),
          category,
          image_url: imageData.publicUrl,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      router.push(`/listing/${data.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10">
      <div className="mx-auto max-w-2xl">

        <Link href="/" className="font-bold text-blue-600">
          ← Back to Marketplace
        </Link>

        <div className="mb-8 mt-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            Start Selling
          </p>
          <h1 className="mt-2 text-4xl font-black text-gray-900">
            Create a listing
          </h1>
          <p className="mt-3 text-gray-500">
            Share something great with your community.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:p-8"
        >
          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Product Photo *
            </label>

            <label className="flex min-h-52 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 transition hover:border-blue-500">
              {preview ? (
                <img
                  src={preview}
                  alt="Product preview"
                  className="h-64 w-full object-contain"
                />
              ) : (
                <>
                  <span className="text-4xl">📷</span>
                  <span className="mt-3 font-semibold text-gray-800">
                    Click to upload photo
                  </span>
                  <span className="mt-1 text-xs text-gray-400">
                    JPG, PNG, WEBP · Maximum 5 MB
                  </span>
                </>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImage}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Product Title *
            </label>
            <input
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. MacBook Air M1 2020"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Description *
            </label>
            <textarea
              required
              maxLength={3000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell buyers about your item..."
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Price (IDR) *
            </label>
            <input
              required
              type="number"
              min="0"
              step="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="1500000"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Seller Email *
            </label>
            <input
              required
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option>Electronics</option>
              <option>Fashion</option>
              <option>Home & Living</option>
              <option>Sports</option>
              <option>Books</option>
              <option>Other</option>
            </select>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-blue-600 py-4 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Publishing..." : "Publish Listing →"}
          </button>

          <p className="text-center text-xs text-gray-400">
            Your listing will be visible to everyone.
          </p>
        </form>
      </div>
    </main>
  );
}
