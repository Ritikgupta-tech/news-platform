import { NextResponse } from "next/server";
import { fetchMarketIndices } from "@/server/market/market-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await fetchMarketIndices();
    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": data.configured
          ? "public, s-maxage=60, stale-while-revalidate=120"
          : "public, s-maxage=300",
      },
    });
  } catch {
    return NextResponse.json(
      {
        status: "unavailable",
        configured: false,
        indices: [],
        source: "Market Feed Unavailable",
        updatedAt: null,
        formattedTime: null,
        marketStatus: "Market feed unavailable",
        disclaimer: "Unable to retrieve market indices. No simulated values are displayed.",
      },
      { status: 503 }
    );
  }
}
