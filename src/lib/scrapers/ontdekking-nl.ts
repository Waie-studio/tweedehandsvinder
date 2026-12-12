import {
  SCRAPER_HEADERS,
  normalizeCategory,
  stripHtml,
  type KringloopSourceDef,
  type ScrapedListing,
} from "./types";

export const ONTDEKKING_SOURCE: KringloopSourceDef = {
  name: "Kringloop De Ontdekking",
  slug: "de-ontdekking",
  type: "kringloop",
  country: "NL",
  baseUrl: "https://kringloopdeontdekking.nl",
  logoColor: "#db2777",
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

export async function scrapeOntdekkingNl(): Promise<ScrapedListing[]> {
  const res = await fetch(
    "https://kringloopdeontdekking.nl/wp-json/wc/store/v1/products?per_page=12",
    {
      headers: SCRAPER_HEADERS,
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from Kringloop De Ontdekking API`);
  }

  const products = (await res.json()) as WcProduct[];
  if (!Array.isArray(products)) {
    throw new Error("Unexpected Kringloop De Ontdekking API response");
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
        externalId: `ont-${p.id}`,
        title,
        description: stripHtml(p.short_description || p.description, 260),
        price: parsedPrice,
        priceType: "fixed" as const,
        category: normalizeCategory(catNames, title),
        condition: "Zo goed als nieuw",
        sellerType: "kringloop" as const,
        city: "Online magazijn",
        country: "NL" as const,
        latitude: null,
        longitude: null,
        imageUrl: p.images?.[0]?.src || null,
        url: p.permalink,
      };
    });
}
