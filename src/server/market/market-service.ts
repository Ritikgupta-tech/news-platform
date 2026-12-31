/**
 * Market Indices Service — Editorial Integrity Compliant
 *
 * Returns real quotes ONLY when MARKET_DATA_API_URL is configured with an
 * authorized external financial data feed returning JSON:
 *   { source: string, updatedAt?: string, marketStatus?: string, delayMinutes?: number,
 *     indices: [{ id, symbol, name, price, change, changePercent, direction, unit? }] }
 *
 * When unconfigured (or if the upstream feed fails), this service MUST NOT fabricate
 * prices or attribute hardcoded figures to third-party vendors such as Refinitiv.
 */

export interface MarketIndex {
  id: string;
  symbol: string;
  name: string;
  price: string;
  change: string;
  changePercent: string;
  direction: "up" | "down" | "flat";
  unit?: string;
}

export interface MarketDataResponse {
  status: "live" | "unconfigured" | "unavailable";
  configured: boolean;
  indices: MarketIndex[];
  source: string;
  updatedAt: string | null;
  formattedTime: string | null;
  marketStatus: string;
  disclaimer: string;
}

interface CacheEntry {
  key: string;
  expiresAt: number;
  data: MarketDataResponse;
}

let cached: CacheEntry | null = null;
const CACHE_TTL_MS = 60_000;

export function clearMarketIndicesCache(): void {
  cached = null;
}

function unconfiguredResponse(status: "unconfigured" | "unavailable" = "unconfigured"): MarketDataResponse {
  return {
    status,
    configured: false,
    indices: [],
    source: status === "unconfigured" ? "No live market data provider configured" : "Market data provider temporarily unavailable",
    updatedAt: null,
    formattedTime: null,
    marketStatus: status === "unconfigured" ? "Editorial Edition · Market feed not connected" : "Market feed unavailable",
    disclaimer:
      status === "unconfigured"
        ? "Live market indices are intentionally hidden until a licensed financial data provider is connected via MARKET_DATA_API_URL. No simulated prices are shown."
        : "The configured market data feed could not be reached. No cached or fabricated values are displayed.",
  };
}

function formatUtcTimestamp(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

export function parseMarketFeedPayload(payload: unknown): MarketDataResponse | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  if (!Array.isArray(p.indices) || p.indices.length === 0) return null;
  if (typeof p.source !== "string" || !p.source.trim()) return null;

  const indices: MarketIndex[] = [];
  for (const raw of p.indices) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    if (
      typeof item.id !== "string" ||
      typeof item.symbol !== "string" ||
      typeof item.name !== "string" ||
      typeof item.price !== "string" ||
      typeof item.change !== "string" ||
      typeof item.changePercent !== "string" ||
      (item.direction !== "up" && item.direction !== "down" && item.direction !== "flat")
    ) {
      continue;
    }
    indices.push({
      id: item.id,
      symbol: item.symbol,
      name: item.name,
      price: item.price,
      change: item.change,
      changePercent: item.changePercent,
      direction: item.direction,
      ...(typeof item.unit === "string" ? { unit: item.unit } : {}),
    });
  }
  if (indices.length === 0) return null;

  const updatedAt =
    typeof p.updatedAt === "string" && !Number.isNaN(new Date(p.updatedAt).getTime())
      ? new Date(p.updatedAt).toISOString()
      : new Date().toISOString();
  const formattedTime = formatUtcTimestamp(updatedAt);
  const delayMinutes = typeof p.delayMinutes === "number" && p.delayMinutes > 0 ? p.delayMinutes : null;

  return {
    status: "live",
    configured: true,
    indices,
    source: p.source.trim(),
    updatedAt,
    formattedTime,
    marketStatus:
      typeof p.marketStatus === "string" && p.marketStatus.trim()
        ? p.marketStatus.trim()
        : delayMinutes
          ? `Delayed ${delayMinutes}m`
          : "Provider timestamped",
    disclaimer:
      delayMinutes
        ? `Quotes supplied by ${p.source.trim()} and delayed at least ${delayMinutes} minutes. For editorial reference only.`
        : `Quotes supplied by ${p.source.trim()}. For editorial and informational reference only.`,
  };
}

/** Synchronous honest status check (never fabricates values). */
export function getMarketIndices(): MarketDataResponse {
  const endpoint = process.env.MARKET_DATA_API_URL?.trim();
  if (!endpoint) return unconfiguredResponse("unconfigured");
  if (cached && cached.key === endpoint && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  return unconfiguredResponse("unavailable");
}

/** Async fetch from a licensed upstream market API when MARKET_DATA_API_URL is set. */
export async function fetchMarketIndices(
  endpointOverride?: string
): Promise<MarketDataResponse> {
  const endpoint = (endpointOverride ?? process.env.MARKET_DATA_API_URL ?? "").trim();
  if (!endpoint) {
    return unconfiguredResponse("unconfigured");
  }
  const now = Date.now();
  if (!endpointOverride && cached && cached.key === endpoint && cached.expiresAt > now) {
    return cached.data;
  }
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return unconfiguredResponse("unavailable");
    }
    const headers: Record<string, string> = { Accept: "application/json" };
    const apiKey = process.env.MARKET_DATA_API_KEY?.trim();
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
    const res = await fetch(url.toString(), {
      headers,
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) return unconfiguredResponse("unavailable");
    const json: unknown = await res.json();
    const parsed = parseMarketFeedPayload(json);
    if (!parsed) return unconfiguredResponse("unavailable");
    if (!endpointOverride) {
      cached = { key: endpoint, expiresAt: now + CACHE_TTL_MS, data: parsed };
    }
    return parsed;
  } catch {
    return unconfiguredResponse("unavailable");
  }
}
