import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const category = searchParams.get("category") || "";
  const source = searchParams.get("source") || "";
  const sellerType = searchParams.get("sellerType") || "";
  const country = searchParams.get("country") || "";
  const freeOnly = searchParams.get("freeOnly") === "true";
  const maxPriceParam = searchParams.get("maxPrice");
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : null;

  const where: Record<string, unknown> = {
    isActive: true,
  };

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { city: { contains: q } },
    ];
  }

  if (category) {
    where.category = category;
  }

  if (source) {
    where.source = { slug: source };
  }

  if (sellerType) {
    where.sellerType = sellerType;
  }

  if (country) {
    where.country = country;
  }

  if (freeOnly) {
    where.priceType = "free";
  } else if (maxPrice !== null && !Number.isNaN(maxPrice) && maxPrice > 0) {
    where.OR = [
      { price: { lte: maxPrice } },
      { priceType: "free" },
    ];
  }

  const [listings, sources] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        source: true,
      },
      orderBy: {
        postedAt: "desc",
      },
      take: 150,
    }),
    prisma.source.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({
    listings,
    sources,
  });
}
