
"use client";

import { useState } from "react";

export default function CreateBandPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  
async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
  
    if (isSubmitting) return;
  
    setIsSubmitting(true);
    setMessage("");
  
    try {
      const response = await fetch("/api/bands", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, description }),
      });
  
      const data = await response.json();
  
      if (!response.ok) {
        setMessage(data.error || "Unable to create band.");
        return;
      }
  
      setMessage("Band created successfully!");
      setName("");
      setDescription("");
    } catch (error) {
      console.error("Band submission failed:", error);
      setMessage("Connection error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }
  

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-16">
      <div className="mx-auto max-w-xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900">
            Create a Band
          </h1>
          <p className="mt-3 text-gray-600">
            Register your band with The Muncie Sampler and
            get ready to submit your music.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm"
        >
          <div className="mb-6">
            <label
              htmlFor="bandName"
              className="mb-2 block font-medium text-gray-800"
            >
              Band Name
            </label>
            <input
              id="bandName"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your band name"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="mb-8">
            <label
              htmlFor="description"
              className="mb-2 block font-medium text-gray-800"
            >
              Band Description
            </label>
            <textarea
              id="description"
              rows={5}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Tell us about your band and your music..."
              className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:border-slate-900 focus:outline-none"
            />
            <p className="mt-2 text-sm text-gray-500">
              Tell listeners what makes your band unique.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Creating Band..." : "Create Band"}
          </button>

          {message && (
            <p
              role="status"
              className="mt-4 text-center text-sm text-slate-700"
            >
              {message}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}