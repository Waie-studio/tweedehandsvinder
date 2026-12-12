import { prisma } from "@/lib/prisma";
import { KRINGWINKEL_SOURCE, scrapeKringwinkelBe } from "./kringwinkel-be";
import {
  KRINGLOOPWINKELONLINE_SOURCE,
  scrapeKringloopwinkelOnlineNl,
} from "./kringloopwinkelonline-nl";
import { ONTDEKKING_SOURCE, scrapeOntdekkingNl } from "./ontdekking-nl";
import {
  TWEEDEHANDS050_SOURCE,
  scrapeTweedehands050Nl,
} from "./tweedehands050-nl";
import type {
  KringloopSourceDef,
  ScrapedListing,
  ScrapeResult,
} from "./types";

interface RegisteredScraper {
  source: KringloopSourceDef;
  run: () => Promise<ScrapedListing[]>;
}

const SCRAPERS: RegisteredScraper[] = [
  { source: KRINGWINKEL_SOURCE, run: scrapeKringwinkelBe },
  { source: TWEEDEHANDS050_SOURCE, run: scrapeTweedehands050Nl },
  { source: KRINGLOOPWINKELONLINE_SOURCE, run: scrapeKringloopwinkelOnlineNl },
  { source: ONTDEKKING_SOURCE, run: scrapeOntdekkingNl },
];

export interface SyncSummary {
  ok: boolean;
  syncedAt: string;
  totalFetched: number;
  totalUpserted: number;
  results: ScrapeResult[];
}

export async function syncKringloopListings(
  onlySlugs?: string[]
): Promise<SyncSummary> {
  const filterSet =
    onlySlugs && onlySlugs.length > 0 ? new Set(onlySlugs) : null;
  const activeScrapers = filterSet
    ? SCRAPERS.filter((s) => filterSet.has(s.source.slug))
    : SCRAPERS;

  const results: ScrapeResult[] = [];
  let totalFetched = 0;
  let totalUpserted = 0;

  for (const entry of activeScrapers) {
    const start = Date.now();
    const { source, run } = entry;

    const dbSource = await prisma.source.upsert({
      where: { slug: source.slug },
      update: {
        name: source.name,
        type: source.type,
        country: source.country,
        baseUrl: source.baseUrl,
        logoColor: source.logoColor,
        isActive: true,
      },
      create: {
        name: source.name,
        slug: source.slug,
        type: source.type,
        country: source.country,
        baseUrl: source.baseUrl,
        logoColor: source.logoColor,
        isActive: true,
      },
    });

    try {
      const items = await run();
      let upserted = 0;

      for (const item of items) {
        const now = new Date();
        await prisma.listing.upsert({
          where: {
            sourceId_externalId: {
              sourceId: dbSource.id,
              externalId: item.externalId,
            },
          },
          update: {
            title: item.title,
            description: item.description,
            price: item.price,
            priceType: item.priceType,
            category: item.category,
            condition: item.condition,
            sellerType: item.sellerType,
            city: item.city,
            postalCode: item.postalCode ?? null,
            country: item.country,
            latitude: item.latitude,
            longitude: item.longitude,
            imageUrl: item.imageUrl,
            url: item.url,
            scrapedAt: now,
            isActive: true,
          },
          create: {
            externalId: item.externalId,
            sourceId: dbSource.id,
            title: item.title,
            description: item.description,
            price: item.price,
            priceType: item.priceType,
            category: item.category,
            condition: item.condition,
            sellerType: item.sellerType,
            city: item.city,
            postalCode: item.postalCode ?? null,
            country: item.country,
            latitude: item.latitude,
            longitude: item.longitude,
            imageUrl: item.imageUrl,
            url: item.url,
            postedAt: item.postedAt ?? now,
            scrapedAt: now,
            isActive: true,
          },
        });
        upserted++;
      }

      if (source.slug === "kringwinkel" && items.length > 0) {
        await prisma.listing.updateMany({
          where: {
            sourceId: dbSource.id,
            externalId: { in: ["kw-3001", "kw-3002"] },
          },
          data: { isActive: false },
        });
      }

      totalFetched += items.length;
      totalUpserted += upserted;
      results.push({
        slug: source.slug,
        name: source.name,
        country: source.country,
        fetched: items.length,
        upserted,
        durationMs: Date.now() - start,
      });
    } catch (err) {
      results.push({
        slug: source.slug,
        name: source.name,
        country: source.country,
        fetched: 0,
        upserted: 0,
        durationMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    ok: results.some((r) => !r.error && r.upserted > 0),
    syncedAt: new Date().toISOString(),
    totalFetched,
    totalUpserted,
    results,
  };
}
