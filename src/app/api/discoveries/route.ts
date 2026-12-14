import { NextResponse } from "next/server";
import type { Discovery } from "@/lib/types";

export const revalidate = 180;
type TokenProfile = { chainId:string; tokenAddress:string; icon?:string };
type Pair = {
  baseToken?:{name?:string;symbol?:string};
  pairAddress?:string;url?:string;priceUsd?:string;
  priceChange?:{h24?:number};volume?:{h24?:number};liquidity?:{usd?:number};
  marketCap?:number;fdv?:number;txns?:{h24?:{buys?:number;sells?:number}};
  info?:{imageUrl?:string};
};
const endpoints=["https://api.dexscreener.com/token-profiles/latest/v1","https://api.dexscreener.com/token-boosts/latest/v1"];
export async function GET(){
 try {
  const responses=await Promise.all(endpoints.map(async url=>{
    const response=await fetch(url,{next:{revalidate:180},headers:{accept:"application/json"}});
    if(!response.ok)return [] as TokenProfile[];
    return await response.json() as TokenProfile[];
  }));
  const unique=new Map<string,TokenProfile>();
  for(const token of responses.flat()){
    if(token?.chainId&&token?.tokenAddress)unique.set(token.chainId+":"+token.tokenAddress,token);
  }
  const candidates=[...unique.values()].slice(0,35);
  const enriched=await Promise.all(candidates.map(async token=>{
    try{
      const response=await fetch("https://api.dexscreener.com/token-pairs/v1/"+encodeURIComponent(token.chainId)+"/"+encodeURIComponent(token.tokenAddress),{next:{revalidate:180}});
      if(!response.ok)return null;
      const pairs=await response.json() as Pair[];
      if(!Array.isArray(pairs)||!pairs.length)return null;
      const pair=pairs.sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0))[0];
      return {
        chain:token.chainId,name:pair.baseToken?.name||"Unknown token",symbol:pair.baseToken?.symbol||"—",
        address:token.tokenAddress,pairAddress:pair.pairAddress,url:pair.url,priceUsd:pair.priceUsd,
        change24h:Number(pair.priceChange?.h24||0),volume24h:Number(pair.volume?.h24||0),
        liquidityUsd:Number(pair.liquidity?.usd||0),marketCap:Number(pair.marketCap||0),fdv:Number(pair.fdv||0),
        buys24h:Number(pair.txns?.h24?.buys||0),sells24h:Number(pair.txns?.h24?.sells||0),
        image:token.icon||pair.info?.imageUrl,source:"live" as const,
        note:"Discovery signal only. Contract, ownership, liquidity quality and project claims have not been independently verified."
      } satisfies Discovery;
    }catch{return null;}
  }));
  const data=(enriched.filter((item):item is Discovery=>item!==null))
    .sort((a,b)=>(b.volume24h||0)+(b.liquidityUsd||0)*.15-((a.volume24h||0)+(a.liquidityUsd||0)*.15)).slice(0,18);
  return NextResponse.json({data,source:"DexScreener public API",updatedAt:new Date().toISOString(),mode:"live"},{headers:{"Cache-Control":"s-maxage=180, stale-while-revalidate=300"}});
 }catch{
  return NextResponse.json({data:[],source:"unavailable",updatedAt:new Date().toISOString(),mode:"unavailable"});
 }
}
