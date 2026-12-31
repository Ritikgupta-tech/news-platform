import { afterEach, describe, expect, it } from "vitest";
import {
  clearMarketIndicesCache,
  getMarketIndices,
  parseMarketFeedPayload,
} from "@/server/market/market-service";

describe("Market Indices Service (Editorial Compliance)", () => {
  const originalUrl = process.env.MARKET_DATA_API_URL;

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.MARKET_DATA_API_URL;
    else process.env.MARKET_DATA_API_URL = originalUrl;
    clearMarketIndicesCache();
  });

  it("never fabricates quotes or attributes Refinitiv when unconfigured", () => {
    delete process.env.MARKET_DATA_API_URL;
    const data = getMarketIndices();

    expect(data.status).toBe("unconfigured");
    expect(data.configured).toBe(false);
    expect(data.indices).toEqual([]);
    expect(data.updatedAt).toBeNull();
    expect(data.source).not.toMatch(/refinitiv/i);
    expect(data.disclaimer).toMatch(/no simulated prices/i);
  });

  it("parses valid licensed upstream market payloads faithfully", () => {
    const parsed = parseMarketFeedPayload({
      source: "Licensed Exchange Feed",
      delayMinutes: 15,
      updatedAt: "2026-12-31T16:00:00Z",
      indices: [
        {
          id: "sp500",
          symbol: "S&P 500",
          name: "S&P 500 Index",
          price: "6,000.00",
          change: "+12.50",
          changePercent: "+0.21%",
          direction: "up",
        },
        {
          id: "invalid",
          symbol: "BAD",
          // Missing required price/change fields — should be dropped safely
        },
      ],
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.status).toBe("live");
    expect(parsed?.configured).toBe(true);
    expect(parsed?.source).toBe("Licensed Exchange Feed");
    expect(parsed?.formattedTime).toContain("UTC");
    expect(parsed?.marketStatus).toContain("Delayed 15m");
    expect(parsed?.indices).toHaveLength(1);
    expect(parsed?.indices[0]?.symbol).toBe("S&P 500");
  });

  it("rejects malformed payloads without source attribution or valid rows", () => {
    expect(parseMarketFeedPayload(null)).toBeNull();
    expect(parseMarketFeedPayload({ indices: [] })).toBeNull();
    expect(parseMarketFeedPayload({ source: "", indices: [{ id: "x" }] })).toBeNull();
  });
});
