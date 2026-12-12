import { NextRequest, NextResponse } from "next/server";
import { syncKringloopListings } from "@/lib/scrapers";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sources?: unknown;
    };
    const sources = Array.isArray(body?.sources)
      ? body.sources.filter((s): s is string => typeof s === "string")
      : undefined;

    const summary = await syncKringloopListings(sources);
    return NextResponse.json(summary, {
      status: summary.ok ? 200 : 502,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Onbekende fout tijdens scrapen",
      },
      { status: 500 }
    );
  }
}
