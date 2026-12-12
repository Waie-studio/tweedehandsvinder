import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import MarketplaceBrowser from "@/components/MarketplaceBrowser";

async function ListingsLoader() {
  const [listings, sources] = await Promise.all([
    prisma.listing.findMany({
      where: { isActive: true },
      include: { source: true },
      orderBy: { postedAt: "desc" },
      take: 120,
    }),
    prisma.source.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedListings = listings.map((l) => ({
    ...l,
    postedAt: l.postedAt.toISOString(),
  }));

  return (
    <MarketplaceBrowser
      initialListings={serializedListings}
      initialSources={sources}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500">
          TweedehandsVinder laden...
        </div>
      }
    >
      <ListingsLoader />
    </Suspense>
  );
}
