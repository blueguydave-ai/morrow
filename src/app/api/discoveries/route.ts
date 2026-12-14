import { NextResponse } from "next/server";
import type { Discovery } from "@/lib/types";
export const revalidate = 180;
const endpoints=["https://api.dexscreener.com/token-profiles/latest/v1","https://api.dexscreener.com/token-boosts/latest/v1"];
export async function GET(){
 try {
  const responses=await Promise.all(endpoints.map(async url=>{const r=await fetch(url,{next:{revalidate:180},headers:{"accept":"application/json"}});if(!r.ok) return [];return r.json();}));
  const raw=[...responses.flatMap(x=>Array.isArray(x)?x:[])];
  const unique=new Map<string,any>(); for(const t of raw){if(t?.chainId&&t?.tokenAddress) unique.set(t.chainId+":"+t.tokenAddress,t);}
  const candidates=[...unique.values()].slice(0,35);
  const enriched=await Promise.all(candidates.map(async t=>{try{const r=await fetch("https://api.dexscreener.com/token-pairs/v1/"+encodeURIComponent(t.chainId)+"/"+encodeURIComponent(t.tokenAddress),{next:{revalidate:180}});if(!r.ok)return null;const pairs=await r.json();if(!Array.isArray(pairs)||!pairs.length)return null;const p=pairs.sort((a:any,b:any)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0))[0];return {chain:t.chainId,name:p.baseToken?.name||"Unknown token",symbol:p.baseToken?.symbol||"—",address:t.tokenAddress,pairAddress:p.pairAddress,url:p.url,priceUsd:p.priceUsd,change24h:Number(p.priceChange?.h24||0),volume24h:Number(p.volume?.h24||0),liquidityUsd:Number(p.liquidity?.usd||0),marketCap:Number(p.marketCap||0),fdv:Number(p.fdv||0),buys24h:Number(p.txns?.h24?.buys||0),sells24h:Number(p.txns?.h24?.sells||0),image:t.icon||p.info?.imageUrl,source:"live" as const,note:"Discovery signal only. Contract, ownership, liquidity quality and project claims have not been independently verified."};}catch{return null;}}));
  const data=(enriched.filter(Boolean) as Discovery[]).sort((a,b)=>(b.volume24h||0)+(b.liquidityUsd||0)*.15-((a.volume24h||0)+(a.liquidityUsd||0)*.15)).slice(0,18);
  return NextResponse.json({data,source:"DexScreener public API",updatedAt:new Date().toISOString(),mode:"live"},{headers:{"Cache-Control":"s-maxage=180, stale-while-revalidate=300"}});
 } catch { return NextResponse.json({data:[],source:"unavailable",updatedAt:new Date().toISOString(),mode:"unavailable"}); }
}
