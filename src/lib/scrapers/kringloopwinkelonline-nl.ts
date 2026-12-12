import {
  SCRAPER_HEADERS,
  normalizeCategory,
  stripHtml,
  type KringloopSourceDef,
  type ScrapedListing,
} from "./types";

export const KRINGLOOPWINKELONLINE_SOURCE: KringloopSourceDef = {
  name: "Kringloopwinkel Online",
  slug: "kringloopwinkelonline",
  type: "kringloop",
  country: "NL",
  baseUrl: "https://www.kringloopwinkelonline.nl",
  logoColor: "#7c3aed",
};

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  body_html?: string;
  product_type?: string;
  tags?: string[];
  published_at?: string;
  variants?: Array<{ price?: string; available?: boolean }>;
  images?: Array<{ src?: string }>;
}

export async function scrapeKringloopwinkelOnlineNl(): Promise<
  ScrapedListing[]
> {
  const res = await fetch(
    "https://www.kringloopwinkelonline.nl/products.json?limit=16",
    {
      headers: SCRAPER_HEADERS,
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from Kringloopwinkel Online`);
  }

  const data = (await res.json()) as { products?: ShopifyProduct[] };
  if (!Array.isArray(data?.products)) {
    throw new Error("Unexpected Kringloopwinkel Online JSON response");
  }

  return data.products
    .filter((p) => p && p.id && p.title && p.handle)
    .map((p) => {
      const title = String(p.title).trim();
      const parsedPrice = Number.parseFloat(p.variants?.[0]?.price ?? "");
      const price = Number.isNaN(parsedPrice) ? null : parsedPrice;
      const rawCat = `${p.product_type || ""} ${(p.tags || []).join(" ")}`;

      return {
        externalId: `kwo-${p.id}`,
        title,
        description: stripHtml(p.body_html, 260),
        price,
        priceType: "fixed" as const,
        category: normalizeCategory(rawCat, title),
        condition: "Gebruikt",
        sellerType: "kringloop" as const,
        city: "Herwen",
        postalCode: "6914 AD",
        country: "NL" as const,
        latitude: 51.8942,
        longitude: 6.1011,
        imageUrl: p.images?.[0]?.src || null,
        url: `https://www.kringloopwinkelonline.nl/products/${p.handle}`,
        postedAt: p.published_at ? new Date(p.published_at) : undefined,
      };
    });
}
