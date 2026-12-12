"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  Search,
  MapPin,
  LayoutGrid,
  Map as MapIcon,
  ExternalLink,
  SlidersHorizontal,
  Sparkles,
  Tag,
  RefreshCw,
} from "lucide-react";
import type { ListingItem } from "./ListingsMap";

const ListingsMap = dynamic(() => import("./ListingsMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[600px] w-full items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-500">
      Kaart wordt geladen...
    </div>
  ),
});

interface SourceItem {
  id: string;
  name: string;
  slug: string;
  type: string;
  country: string;
  logoColor: string;
}

const CATEGORIES = [
  "Meubels",
  "Elektronica",
  "Fietsen",
  "Kleding",
  "Huis & Keuken",
  "Kunst & Decoratie",
  "Boeken & Media",
  "Speelgoed",
  "Tuin & Klussen",
];

function formatPrice(price: number | null, priceType: string) {
  if (priceType === "free") return "Gratis";
  if (price === null || priceType === "bidding") {
    return price !== null
      ? `Bieden vanaf € ${price.toLocaleString("nl-BE")}`
      : "Bieden";
  }
  return `€ ${price.toLocaleString("nl-BE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function MarketplaceBrowser({
  initialListings,
  initialSources,
}: {
  initialListings: ListingItem[];
  initialSources: SourceItem[];
}) {
  const [listings, setListings] = useState<ListingItem[]>(initialListings);
  const [sources, setSources] = useState<SourceItem[]>(initialSources);
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Filters
  const [q, setQ] = useState("");
  const [selectedSource, setSelectedSource] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sellerType, setSellerType] = useState("");
  const [country, setCountry] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (selectedSource) params.set("source", selectedSource);
      if (selectedCategory) params.set("category", selectedCategory);
      if (sellerType) params.set("sellerType", sellerType);
      if (country) params.set("country", country);
      if (freeOnly) params.set("freeOnly", "true");
      if (maxPrice && !freeOnly) params.set("maxPrice", maxPrice);

      const res = await fetch(`/api/listings?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings);
        if (Array.isArray(data.sources)) {
          setSources(data.sources);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [q, selectedSource, selectedCategory, sellerType, country, freeOnly, maxPrice]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchListings();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchListings]);

  const resetFilters = () => {
    setQ("");
    setSelectedSource("");
    setSelectedCategory("");
    setSellerType("");
    setCountry("");
    setFreeOnly(false);
    setMaxPrice("");
  };

  const handleSyncKringloop = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/scrape", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setSyncMessage(
          data?.error || "Synchronisatie mislukt. Probeer het opnieuw."
        );
        return;
      }
      const okSources = Array.isArray(data.results)
        ? data.results.filter((r: { error?: string; upserted: number }) => !r.error && r.upserted > 0).length
        : 0;
      setSyncMessage(
        `${data.totalUpserted} echte kringloop-zoekertjes gesynchroniseerd uit ${okSources} bronnen.`
      );
      await fetchListings();
    } catch {
      setSyncMessage("Kon de kringloop-sync niet uitvoeren.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-zinc-900">
                TweedehandsVinder
              </h1>
              <p className="text-xs text-zinc-500">
                2dehands.be, Marktplaats, Kringwinkel &amp; meer op één plek
              </p>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex flex-1 flex-wrap items-center gap-2 sm:flex-nowrap lg:max-w-2xl">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Zoek op product, merk of stad (bv. fiets, Gent, dressoir)..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <button
              type="button"
              onClick={handleSyncKringloop}
              disabled={syncing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              />
              {syncing ? "Synchroniseren..." : "Live kringloop sync"}
            </button>
            <div className="flex shrink-0 rounded-xl border border-zinc-200 bg-zinc-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === "grid"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Lijst
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === "map"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Kaart
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar filters */}
          <aside className="w-full shrink-0 space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 lg:w-64 lg:self-start">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
                Filters
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-emerald-600 hover:underline"
              >
                Wis alles
              </button>
            </div>

            {/* Land */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Land
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: "Alles", value: "" },
                  { label: "België", value: "BE" },
                  { label: "Nederland", value: "NL" },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setCountry(opt.value)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                      country === opt.value
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Type verkoper */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Aanbieder
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: "Alles", value: "" },
                  { label: "Particulier", value: "particulier" },
                  { label: "Kringloop", value: "kringloop" },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSellerType(opt.value)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                      sellerType === opt.value
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bron */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Platform / Bron
              </label>
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-800 outline-none focus:border-emerald-500"
              >
                <option value="">Alle bronnen ({sources.length})</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name} ({s.country})
                  </option>
                ))}
              </select>
            </div>

            {/* Categorie */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Categorie
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-800 outline-none focus:border-emerald-500"
              >
                <option value="">Alle categorieën</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Prijs */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Prijs
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-700">
                <input
                  type="checkbox"
                  checked={freeOnly}
                  onChange={(e) => setFreeOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                />
                Alleen gratis af te halen
              </label>
              {!freeOnly && (
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max prijs (€)"
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-800 outline-none focus:border-emerald-500"
                />
              )}
            </div>
          </aside>

          {/* Results area */}
          <div className="flex-1 space-y-4">
            {syncMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
                {syncMessage}
              </div>
            )}
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-600">
                {loading ? (
                  "Zoekertjes laden..."
                ) : (
                  <>
                    <span className="font-semibold text-zinc-900">
                      {listings.length}
                    </span>{" "}
                    {listings.length === 1 ? "zoekertje" : "zoekertjes"} gevonden
                  </>
                )}
              </p>
            </div>

            {viewMode === "map" ? (
              <ListingsMap listings={listings} />
            ) : listings.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center">
                <Tag className="mb-3 h-8 w-8 text-zinc-400" />
                <p className="text-sm font-medium text-zinc-900">
                  Geen zoekertjes gevonden
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Probeer een andere zoekterm of wis je filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((item) => (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:border-emerald-300 hover:shadow-md"
                  >
                    <div className="relative h-48 w-full overflow-hidden bg-zinc-100">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                          Geen foto
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm"
                          style={{ backgroundColor: item.source.logoColor }}
                        >
                          {item.source.name}
                        </span>
                        <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium text-zinc-700 backdrop-blur-sm">
                          {item.sellerType === "kringloop"
                            ? "Kringloop"
                            : "Particulier"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-emerald-700">
                            {item.category}
                          </span>
                          {item.condition && (
                            <span className="text-[11px] text-zinc-400">
                              {item.condition}
                            </span>
                          )}
                        </div>
                        <h2 className="line-clamp-2 text-sm font-semibold text-zinc-900">
                          {item.title}
                        </h2>
                        {item.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                        <div>
                          <p className="text-sm font-bold text-zinc-900">
                            {formatPrice(item.price, item.priceType)}
                          </p>
                          <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                            <MapPin className="h-3 w-3" />
                            {item.city
                              ? `${item.city} (${item.country})`
                              : item.country}
                          </p>
                        </div>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-600"
                        >
                          Bekijk
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
