import {
  SCRAPER_HEADERS,
  normalizeCategory,
  stripHtml,
  type KringloopSourceDef,
  type ScrapedListing,
} from "./types";

export const TWEEDEHANDS050_SOURCE: KringloopSourceDef = {
  name: "Tweedehands050",
  slug: "tweedehands050",
  type: "kringloop",
  country: "NL",
  baseUrl: "https://www.tweedehands050.nl",
  logoColor: "#0284c7",
};

interface WcProduct {
  id: number;
  name: string;
  permalink: string;
  short_description?: string;
  description?: string;
  prices?: {
    price?: string;
    currency_minor_unit?: number;
  };
  categories?: Array<{ name: string }>;
  images?: Array<{ src?: string }>;
}

export async function scrapeTweedehands050Nl(): Promise<ScrapedListing[]> {
  const res = await fetch(
    "https://www.tweedehands050.nl/wp-json/wc/store/v1/products?per_page=16",
    {
      headers: SCRAPER_HEADERS,
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from Tweedehands050 API`);
  }

  const products = (await res.json()) as WcProduct[];
  if (!Array.isArray(products)) {
    throw new Error("Unexpected Tweedehands050 API response");
  }

  return products
    .filter((p) => p && p.id && p.name && p.permalink)
    .map((p) => {
      const minorUnit = Number(p.prices?.currency_minor_unit ?? 2);
      const rawPrice = Number(p.prices?.price);
      const parsedPrice =
        Number.isFinite(rawPrice) && rawPrice > 0
          ? rawPrice / Math.pow(10, minorUnit)
          : null;

      const catNames = (p.categories || []).map((c) => c.name).join(" ");
      const title = stripHtml(p.name, 140) || String(p.name);

      return {
        externalId: `t050-${p.id}`,
        title,
        description: stripHtml(p.short_description || p.description, 260),
        price: parsedPrice,
        priceType: "fixed" as const,
        category: normalizeCategory(catNames, title),
        condition: "Gebruikt",
        sellerType: "kringloop" as const,
        city: "Groningen",
        postalCode: "9712",
        country: "NL" as const,
        latitude: 53.2194,
        longitude: 6.5665,
        imageUrl: p.images?.[0]?.src || null,
        url: p.permalink,
      };
    });
}
