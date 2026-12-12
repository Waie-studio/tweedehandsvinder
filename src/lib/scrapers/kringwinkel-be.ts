import * as cheerio from "cheerio";
import {
  SCRAPER_HEADERS,
  normalizeCategory,
  type KringloopSourceDef,
  type ScrapedListing,
} from "./types";

export const KRINGWINKEL_SOURCE: KringloopSourceDef = {
  name: "De Kringwinkel",
  slug: "kringwinkel",
  type: "kringloop",
  country: "BE",
  baseUrl: "https://www.kringwinkel.be",
  logoColor: "#16a34a",
};

interface KringwinkelEndpoint {
  url: string;
  defaultCategory: string;
  isAuction: boolean;
  isHobbies?: boolean;
}

const ENDPOINTS: KringwinkelEndpoint[] = [
  {
    url: "https://www.kringwinkel.be/kleding",
    defaultCategory: "Kleding",
    isAuction: false,
  },
  {
    url: "https://www.kringwinkel.be/veiling/meubels",
    defaultCategory: "Meubels",
    isAuction: true,
  },
  {
    url: "https://www.kringwinkel.be/veiling/elektro",
    defaultCategory: "Elektronica",
    isAuction: true,
  },
  {
    url: "https://www.kringwinkel.be/veiling/koken-en-tafelen",
    defaultCategory: "Huis & Keuken",
    isAuction: true,
  },
  {
    url: "https://www.kringwinkel.be/veiling/kunst-en-decoratie",
    defaultCategory: "Kunst & Decoratie",
    isAuction: true,
  },
  {
    url: "https://www.kringwinkel.be/veiling/vrije-tijd-en-hobby",
    defaultCategory: "Speelgoed",
    isAuction: true,
    isHobbies: true,
  },
];

function parseEuroPrice(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,]/g, "");
  if (!cleaned) return null;
  const normalized = cleaned.replace(/\./g, "").replace(",", ".");
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) ? val : null;
}

function parseCondition(badges: string[]): string | null {
  const joined = badges.map((b) => b.toLowerCase()).join(" ");
  if (joined.includes("zogoedalsnieuw") || joined.includes("zo goed als nieuw")) {
    return "Zo goed als nieuw";
  }
  if (joined.includes("nieuw")) return "Nieuw";
  if (joined.includes("gebruikt")) return "Gebruikt";
  if (joined.includes("opknapper")) return "Opknapper";
  return null;
}

async function fetchEndpoint(
  endpoint: KringwinkelEndpoint
): Promise<ScrapedListing[]> {
  const res = await fetch(endpoint.url, {
    headers: SCRAPER_HEADERS,
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${endpoint.url}`);
  }
  const html = await res.text();
  const $ = cheerio.load(html);

  const items: ScrapedListing[] = [];
  $("article.vl-card").each((_, el) => {
    if (items.length >= 8) return false;
    const card = $(el);

    const title = card.find(".vl-card-title").text().replace(/\s+/g, " ").trim();
    if (!title) return;

    let href = "";
    card.find("a[href]").each((__, a) => {
      const candidate = $(a).attr("href") || "";
      if (
        candidate &&
        !candidate.includes("login.kringwinkel.be") &&
        !candidate.includes("/winkelwagen")
      ) {
        href = candidate;
        return false;
      }
    });
    if (!href) return;

    const url = new URL(href, "https://www.kringwinkel.be").toString();
    const imageUrl = card.find("img.vl-card-img").attr("src") || null;

    let rawId = card.attr("data-item-id") || "";
    if (!rawId && imageUrl) {
      const match = imageUrl.match(/\/item\/(\d+)\//);
      if (match) rawId = match[1];
    }
    if (!rawId) {
      const segments = new URL(url).pathname.split("/").filter(Boolean);
      rawId = segments[segments.length - 1] || title.slice(0, 24);
    }
    const externalId = `kw-${rawId}`;

    const price = parseEuroPrice(card.find(".vl-card-bid-amount").text());
    const bidLabel = card.find(".vl-card-bid-label").text().toLowerCase();
    const priceType: "fixed" | "bidding" | "free" =
      endpoint.isAuction || bidLabel.includes("bod") ? "bidding" : "fixed";

    const badges = card
      .find(".mijn-badge")
      .map((__, b) => $(b).text().trim())
      .get();
    const condition = parseCondition(badges);

    const city =
      card.find(".vl-card-meta").text().replace(/\s+/g, " ").trim() || null;

    const latParsed = Number.parseFloat(card.attr("data-loc-lat") || "");
    const lonParsed = Number.parseFloat(card.attr("data-loc-lon") || "");
    const latitude = Number.isNaN(latParsed) ? null : latParsed;
    const longitude = Number.isNaN(lonParsed) ? null : lonParsed;

    let category = endpoint.defaultCategory;
    if (endpoint.isHobbies) {
      category = normalizeCategory("vrije tijd", title);
    } else if (normalizeCategory("", title) === "Fietsen") {
      category = "Fietsen";
    }

    const description =
      priceType === "bidding"
        ? `Online veilingstuk bij De Kringwinkel${city ? ` (${city})` : ""}.`
        : `Webshop-artikel bij De Kringwinkel${city ? ` (${city})` : ""}.`;

    items.push({
      externalId,
      title,
      description,
      price,
      priceType,
      category,
      condition,
      sellerType: "kringloop",
      city,
      country: "BE",
      latitude,
      longitude,
      imageUrl,
      url,
    });
  });

  return items;
}

export async function scrapeKringwinkelBe(): Promise<ScrapedListing[]> {
  const settled = await Promise.allSettled(
    ENDPOINTS.map((ep) => fetchEndpoint(ep))
  );

  const byId = new Map<string, ScrapedListing>();
  const errors: string[] = [];

  for (const res of settled) {
    if (res.status === "fulfilled") {
      for (const item of res.value) {
        if (!byId.has(item.externalId)) {
          byId.set(item.externalId, item);
        }
      }
    } else {
      errors.push(
        res.reason instanceof Error ? res.reason.message : String(res.reason)
      );
    }
  }

  if (byId.size === 0 && errors.length > 0) {
    throw new Error(errors.join("; "));
  }

  return Array.from(byId.values());
}
