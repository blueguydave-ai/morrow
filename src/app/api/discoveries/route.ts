import { NextResponse } from "next/server";
import type { Discovery } from "@/lib/types";

export const revalidate = 180;

type TokenProfile = { chainId: string; tokenAddress: string; icon?: string };
type Pair = {
  baseToken?: { name?: string; symbol?: string };
  pairAddress?: string;
  url?: string;
  priceUsd?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  liquidity?: { usd?: number };
  marketCap?: number;
  fdv?: number;
  txns?: { h24?: { buys?: number; sells?: number } };
  info?: { imageUrl?: string };
};

const endpoints = [
  "https://api.dexscreener.com/token-profiles/latest/v1",
  "https://api.dexscreener.com/token-boosts/latest/v1",
];
const REQUEST_TIMEOUT_MS = 4_500;
const MAX_ENRICHMENT_REQUESTS = 8;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    next: { revalidate: 180 },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Provider returned ${response.status}`);
  return response.json() as Promise<T>;
}

function basicDiscovery(token: TokenProfile): Discovery {
  return {
    chain: token.chainId,
    name: "Newly surfaced token",
    symbol: "—",
    address: token.tokenAddress,
    change24h: 0,
    image: token.icon,
    source: "live",
    note: "Recently surfaced by the discovery feed. Market data could not be enriched yet; no project or security assessment has been performed.",
  };
}

export async function GET() {
  try {
    // Only two discovery requests are needed to assemble the initial candidate list.
    const responses = await Promise.allSettled(
      endpoints.map((url) => fetchJson<TokenProfile[]>(url)),
    );
    const unique = new Map<string, TokenProfile>();
    for (const result of responses) {
      if (result.status !== "fulfilled" || !Array.isArray(result.value)) continue;
      for (const token of result.value) {
        if (token?.chainId && token?.tokenAddress) {
          unique.set(token.chainId + ":" + token.tokenAddress, token);
        }
      }
    }

    if (unique.size === 0) {
      throw new Error("Discovery providers returned no candidates");
    }

    // Bound upstream fan-out. The UI can refresh later; it should not wait on 35 requests.
    const candidates = [...unique.values()].slice(0, MAX_ENRICHMENT_REQUESTS);
    const enriched = await Promise.all(
      candidates.map(async (token): Promise<Discovery> => {
        try {
          const pairs = await fetchJson<Pair[]>(
            "https://api.dexscreener.com/token-pairs/v1/" +
              encodeURIComponent(token.chainId) +
              "/" +
              encodeURIComponent(token.tokenAddress),
          );
          if (!Array.isArray(pairs) || pairs.length === 0) return basicDiscovery(token);

          const pair = [...pairs].sort(
            (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0),
          )[0];

          return {
            chain: token.chainId,
            name: pair.baseToken?.name || "Unknown token",
            symbol: pair.baseToken?.symbol || "—",
            address: token.tokenAddress,
            pairAddress: pair.pairAddress,
            url: pair.url,
            priceUsd: pair.priceUsd,
            change24h: Number(pair.priceChange?.h24 ?? 0),
            volume24h: Number(pair.volume?.h24 ?? 0),
            liquidityUsd: Number(pair.liquidity?.usd ?? 0),
            marketCap: Number(pair.marketCap ?? 0),
            fdv: Number(pair.fdv ?? 0),
            buys24h: Number(pair.txns?.h24?.buys ?? 0),
            sells24h: Number(pair.txns?.h24?.sells ?? 0),
            image: token.icon || pair.info?.imageUrl,
            source: "live",
            note: "Discovery signal only. Contract, ownership, liquidity quality and project claims have not been independently verified.",
          };
        } catch {
          // Keep the candidate visible when enrichment is slow or unavailable.
          return basicDiscovery(token);
        }
      }),
    );

    const data = enriched
      .sort(
        (a, b) =>
          (b.volume24h ?? 0) + (b.liquidityUsd ?? 0) * 0.15 -
          ((a.volume24h ?? 0) + (a.liquidityUsd ?? 0) * 0.15),
      );

    return NextResponse.json(
      {
        data,
        source: "DexScreener public API",
        updatedAt: new Date().toISOString(),
        mode: "live",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=180, stale-while-revalidate=600",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        data: [],
        source: "unavailable",
        updatedAt: new Date().toISOString(),
        mode: "unavailable",
        message: "Live discovery data is temporarily unavailable.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
      },
    );
  }
}
