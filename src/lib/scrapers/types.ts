import * as cheerio from "cheerio";

export interface ScrapedListing {
  externalId: string;
  title: string;
  description: string | null;
  price: number | null;
  priceType: "fixed" | "bidding" | "free";
  category: string;
  condition: string | null;
  sellerType: "kringloop";
  city: string | null;
  postalCode?: string | null;
  country: "BE" | "NL";
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  url: string;
  postedAt?: Date;
}

export interface KringloopSourceDef {
  name: string;
  slug: string;
  type: "kringloop";
  country: "BE" | "NL";
  baseUrl: string;
  logoColor: string;
}

export interface ScrapeResult {
  slug: string;
  name: string;
  country: "BE" | "NL";
  fetched: number;
  upserted: number;
  durationMs: number;
  error?: string;
}

export const SCRAPER_HEADERS: Record<string, string> = {
  "User-Agent":
    "TweedehandsVinder/1.0 (+https://github.com/Waie-studio/tweedehandsvinder)",
  "Accept-Language": "nl-BE,nl;q=0.9",
};

export function stripHtml(
  html: string | null | undefined,
  maxLen = 260
): string | null {
  if (!html) return null;
  const $ = cheerio.load(html);
  const text = $.text().replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

export function normalizeCategory(raw: string, title = ""): string {
  const haystack = `${raw} ${title}`.toLowerCase();

  if (
    ["fiets", "e-bike", "mountainbike", "racefiets"].some((k) =>
      haystack.includes(k)
    )
  ) {
    return "Fietsen";
  }

  if (
    [
      "keuken",
      "koken",
      "tafelen",
      "servies",
      "bord",
      "glas",
      "vaas",
      "bakje",
      "pan",
      "bestek",
    ].some((k) => haystack.includes(k))
  ) {
    return "Huis & Keuken";
  }

  if (
    [
      "meubel",
      "kast",
      "tafel",
      "stoel",
      "zetel",
      "bank",
      "dressoir",
      "bureau",
      "bed",
      "fauteuil",
      "kluis",
    ].some((k) => haystack.includes(k))
  ) {
    return "Meubels";
  }

  if (
    [
      "elektro",
      "computer",
      "printer",
      "audio",
      "stereo",
      "receiver",
      "platenspeler",
      "camera",
      "tv",
      "telefoon",
      "laptop",
      "lamp",
      "verlichting",
    ].some((k) => haystack.includes(k))
  ) {
    return "Elektronica";
  }

  if (
    [
      "kleding",
      "schoen",
      "hakken",
      "sneaker",
      "jas",
      "trui",
      "vest",
      "jurk",
      "broek",
      "handtas",
      "clutch",
      "backpack",
      "tas",
    ].some((k) => haystack.includes(k))
  ) {
    return "Kleding";
  }

  if (
    [
      "speelgoed",
      "kinder",
      "lego",
      "spel",
      "puzzel",
      "pop",
      "knuffel",
      "frozen",
    ].some((k) => haystack.includes(k))
  ) {
    return "Speelgoed";
  }

  if (
    ["tuin", "klus", "gereedschap", "boor", "zaag"].some((k) =>
      haystack.includes(k)
    )
  ) {
    return "Tuin & Klussen";
  }

  if (
    [
      "kunst",
      "decoratie",
      "schilderij",
      "litho",
      "beeld",
      "antiek",
      "vintage",
    ].some((k) => haystack.includes(k))
  ) {
    return "Kunst & Decoratie";
  }

  if (
    ["boek", "strip", "lp", "vinyl", "cd", "dvd"].some((k) =>
      haystack.includes(k)
    )
  ) {
    return "Boeken & Media";
  }

  return "Kunst & Decoratie";
}
