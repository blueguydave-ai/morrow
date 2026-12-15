import { NextResponse } from "next/server";

const CHAINS: Record<string,string> = {
  ethereum:"1", eth:"1", bsc:"56", "bnb":"56", polygon:"137",
  arbitrum:"42161", base:"8453", optimism:"10", avalanche:"43114",
  fantom:"250", cronos:"25"
};
type GoPlusHolder = {
  address?: string | null;
  tag?: string | null;
  percent?: string | number | null;
  is_contract?: number | string | null;
};
type SecurityHolder = {
  address: string;
  tag: string;
  percent: number;
  isContract: boolean;
};

const FLAGS: Record<string,string> = {
  is_honeypot:"Honeypot detected",
  is_mintable:"Mint function present",
  can_take_back_ownership:"Ownership can be reclaimed",
  owner_change_balance:"Owner can change balances",
  hidden_owner:"Hidden owner detected",
  selfdestruct:"Self-destruct capability",
  is_blacklisted:"Blacklist capability",
  transfer_pausable:"Transfers can be paused",
  slippage_modifiable:"Trading tax/slippage can be modified"
};

export async function GET(_request:Request,{params}:{params:Promise<{chain:string;address:string}>}) {
  const {chain,address}=await params;
  const chainId=CHAINS[chain.toLowerCase()];
  if(!chainId) return NextResponse.json({error:"GoPlus security checks are not currently supported for this network.",supportedChains:Object.keys(CHAINS)},{status:400});
  if(!/^0x[a-fA-F0-9]{40}$/.test(address)) return NextResponse.json({error:"A valid EVM token contract address is required."},{status:400});
  try {
    const url=new URL("https://api.gopluslabs.io/api/v1/token_security/"+chainId);
    url.searchParams.set("contract_addresses",address.toLowerCase());
    const response=await fetch(url,{headers:{accept:"application/json"},next:{revalidate:300}});
    if(!response.ok) return NextResponse.json({error:"The security provider is temporarily unavailable.",providerStatus:response.status},{status:502});
    const body=await response.json();
    if(body?.code!==1) return NextResponse.json({error:body?.message||"The security provider returned an unsuccessful response."},{status:502});
    const record=body?.result?.[address.toLowerCase()] ?? body?.result?.[address] ?? null;
    if(!record) return NextResponse.json({error:"No security record was returned for this contract."},{status:404});
    const flags=Object.entries(FLAGS).filter(([key])=>record[key]==="1").map(([,label])=>label);
    const holders:SecurityHolder[]=Array.isArray(record.holders)?(record.holders as GoPlusHolder[]).slice(0,10).map((holder)=>({
      address:String(holder.address||""),
      tag:String(holder.tag||""),
      percent:Number(holder.percent||0),
      isContract:holder.is_contract===1 || holder.is_contract==="1"
    })):[];
    return NextResponse.json({
      provider:"GoPlus Security",
      checkedAt:new Date().toISOString(),
      chain:chain.toLowerCase(),
      address:address.toLowerCase(),
      openSource:record.is_open_source==="1",
      proxy:record.is_proxy==="1",
      honeypot:record.is_honeypot==="1",
      buyTax:record.buy_tax??null,
      sellTax:record.sell_tax??null,
      holderCount:record.holder_count??null,
      flags,
      rawFlags:Object.fromEntries(Object.keys(FLAGS).map(key=>[key,record[key]??null])),
      holders,
      topHolderPercent:holders.length?Math.max(...holders.map((h)=>h.percent)):null,
      sourceUrl:"https://docs.gopluslabs.io/reference/tokensecurityusingget_1"
    },{headers:{"Cache-Control":"s-maxage=300, stale-while-revalidate=600"}});
  } catch {
    return NextResponse.json({error:"Unable to complete the security check right now."},{status:502});
  }
}
