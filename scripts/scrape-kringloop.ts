import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { syncKringloopListings } from "../src/lib/scrapers";

async function main() {
  console.log("Start live kringloop-sync...");
  const summary = await syncKringloopListings();

  for (const r of summary.results) {
    if (r.error) {
      console.error(
        `[FOUT] ${r.name} (${r.country}): ${r.error} (${r.durationMs}ms)`
      );
    } else {
      console.log(
        `[OK] ${r.name} (${r.country}): ${r.fetched} opgehaald, ${r.upserted} opgeslagen (${r.durationMs}ms)`
      );
    }
  }

  const [activeSources, activeListings, activeKringloop] = await Promise.all([
    prisma.source.count({ where: { isActive: true } }),
    prisma.listing.count({ where: { isActive: true } }),
    prisma.listing.count({
      where: { isActive: true, sellerType: "kringloop" },
    }),
  ]);

  console.log(
    `\nTotaal gesynchroniseerd: ${summary.totalUpserted}/${summary.totalFetched} items.`
  );
  console.log(
    `Database status: ${activeSources} actieve bronnen, ${activeListings} actieve zoekertjes (waarvan ${activeKringloop} kringloop).`
  );
}

main()
  .catch((err) => {
    console.error("Scrape script mislukt:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
