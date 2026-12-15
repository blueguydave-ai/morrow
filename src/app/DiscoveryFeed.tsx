"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, ChevronRight, ShieldCheck, ShieldAlert, BookOpen, Activity, Compass, ArrowUpRight } from "lucide-react";
import type { Discovery } from "@/lib/types";

type Payload = { data: Discovery[]; source: string; updatedAt: string; mode: string };
type SecurityData = {
  checkedAt: string;
  rawFlags: Record<string, string | null>;
  honeypot: boolean;
  buyTax: string | null;
  sellTax: string | null;
  holderCount: string | null;
  flags: string[];
  topHolderPercent: number | null;
  sourceUrl: string;
};

const money = (n?: number) =>
  !n ? "—" : n >= 1e9 ? "$" + (n / 1e9).toFixed(2) + "B" :
  n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" :
  n >= 1e3 ? "$" + (n / 1e3).toFixed(1) + "K" : "$" + n.toFixed(2);

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="bg-[#f5f3ec] p-4"><div className="eyebrow mb-2">{label}</div><div className="serif text-[21px]">{value}</div></div>;
}

function SecurityPanel({ chain, address }: { chain: string; address: string }) {
  const [data, setData] = useState<SecurityData | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "unsupported" | "error">("idle");
  const [message, setMessage] = useState("");
  const run = async () => {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/security/" + encodeURIComponent(chain) + "/" + encodeURIComponent(address), { signal: AbortSignal.timeout(10000) });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body.error || "Security check unavailable.");
        setStatus(response.status === 400 ? "unsupported" : "error");
        return;
      }
      setData(body);
      setStatus("ready");
    } catch {
      setMessage("Could not reach the security provider. Please try again.");
      setStatus("error");
    }
  };

  return <section className="border border-[#d8d6cb] p-5 my-8">
    <div className="flex items-center justify-between gap-4"><div><div className="eyebrow mb-2">Independent provider check</div><h3 className="serif text-[25px]">Contract security signals</h3><p className="text-[11px] text-[#777b70] mt-1">GoPlus · EVM token security</p></div><ShieldCheck size={22} className="text-[#718264]"/></div>
    {status === "idle" && <div className="mt-5"><p className="text-[12px] leading-5 text-[#777b70]">Run a live security lookup for this contract. Provider indicators are not a complete audit.</p><button onClick={run} className="mt-4 border border-[#8b8d7e] px-4 py-3 text-[10px] uppercase tracking-widest hover:bg-[#ebe9df]">Check contract</button></div>}
    {status === "loading" && <p className="text-[12px] text-[#777b70] mt-5">Requesting current provider data…</p>}
    {(status === "error" || status === "unsupported") && <div className="mt-5"><p className="text-[12px] text-[#9c5d48]">{message}</p><button onClick={run} className="text-[10px] uppercase tracking-widest underline mt-3">Try again</button></div>}
    {status === "ready" && data && <div className="mt-5">
      <div className="grid grid-cols-2 gap-3">
        {[
          ["Honeypot flag", data.rawFlags.is_honeypot === "1" ? "Detected" : data.rawFlags.is_honeypot === "0" ? "Not detected" : "Unknown"],
          ["Open source", data.rawFlags.is_open_source === "1" ? "Yes" : data.rawFlags.is_open_source === "0" ? "No" : "Unknown"],
          ["Buy tax", data.buyTax === null ? "Unknown" : (Number(data.buyTax) * 100).toFixed(2) + "%"],
          ["Sell tax", data.sellTax === null ? "Unknown" : (Number(data.sellTax) * 100).toFixed(2) + "%"],
          ["Holder count", data.holderCount ?? "Unknown"],
          ["Proxy contract", data.rawFlags.is_proxy === "1" ? "Yes" : data.rawFlags.is_proxy === "0" ? "No" : "Unknown"],
        ].map(([label, value]) => <div key={label} className="bg-[#ebe9df] p-3"><div className="eyebrow mb-1">{label}</div><div className="serif text-[20px]">{value}</div></div>)}
      </div>
      {data.flags.length > 0 ? <div className="mt-5"><div className="eyebrow mb-2 text-[#9c5d48]">Provider-reported risk indicators</div><ul className="list-disc pl-5 text-[12px] leading-6 text-[#9c5d48]">{data.flags.map(flag => <li key={flag}>{flag}</li>)}</ul></div> : <p className="text-[12px] text-[#637958] mt-5">No listed risk flags were returned. This does not establish that the token is safe.</p>}
      {data.topHolderPercent !== null && <p className="text-[11px] text-[#777b70] mt-4">Largest returned holder: {(data.topHolderPercent * 100).toFixed(2)}% of supply.</p>}
      <div className="text-[10px] text-[#85877c] mt-5">Checked {new Date(data.checkedAt).toLocaleString()} · <a className="underline" href={data.sourceUrl} target="_blank" rel="noreferrer">Provider methodology</a></div>
    </div>}
  </section>;
}

export default function DiscoveryFeed() {
  const [payload, setPayload] = useState<Payload>({ data: [], source: "", updatedAt: "", mode: "loading" });
  const [query, setQuery] = useState("");
  const [chain, setChain] = useState("all");
  const [selected, setSelected] = useState<Discovery | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    try {
      const response = await fetch("/api/discoveries", { signal: AbortSignal.timeout(12000), cache: "no-store" });
      const next = await response.json();
      setPayload(response.ok ? next : { ...next, mode: "unavailable" });
    } catch {
      setPayload(previous => ({ ...previous, mode: "unavailable" }));
    } finally {
      setLoading(false);
    }
  }, [loading]);

  useEffect(() => { void refresh(); }, []); // Initial request only.

  const chains = useMemo(() => ["all", ...Array.from(new Set(payload.data.map(item => item.chain))).sort()], [payload.data]);
  const filtered = payload.data.filter(item =>
    (chain === "all" || item.chain === chain) &&
    [item.name, item.symbol, item.chain, item.address].join(" ").toLowerCase().includes(query.toLowerCase())
  );

  return <section id="discover" className="bg-[#ebe9df] border-y hairline">
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div><div className="eyebrow mb-3">01 / The field</div><h2 className="serif text-[38px] md:text-[48px] tracking-[-.03em]">Signals worth a closer look.</h2><p className="text-[12px] text-[#777b70] mt-3 max-w-xl">A live discovery feed of newly surfaced tokens and market activity. Inclusion is not an endorsement or a safety assessment.</p></div>
        <button onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest border border-[#c8c7bb] px-4 py-3 hover:bg-[#f5f3ec] disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""}/> {loading ? "Refreshing…" : "Refresh feed"}</button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex items-center gap-2 bg-[#f5f3ec] border border-[#d8d6cb] px-3 flex-1"><Search size={15} className="text-[#8b8d7e]"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search project, ticker, chain or address" className="bg-transparent outline-none py-3 text-[12px] w-full"/></div>
        <select value={chain} onChange={event => setChain(event.target.value)} className="bg-[#f5f3ec] border border-[#d8d6cb] px-4 py-3 text-[12px] outline-none">{chains.map(item => <option key={item} value={item}>{item === "all" ? "All networks" : item}</option>)}</select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#d8d6cb] border border-[#d8d6cb] mb-7">
        <Metric label="Projects surfaced" value={String(payload.data.length).padStart(2, "0")}/><Metric label="Data source" value={payload.mode === "live" ? "Live feed" : "Awaiting feed"}/><Metric label="Refresh cadence" value="~3 minutes"/><Metric label="Research status" value="Preliminary"/>
      </div>
      <div className="bg-[#f5f3ec] border border-[#d8d6cb]">
        <div className="hidden md:grid grid-cols-[2fr_.8fr_1fr_1fr_1fr_.7fr] px-5 py-3 border-b hairline eyebrow"><span>Asset / network</span><span>Price</span><span>24h change</span><span>Volume 24h</span><span>Liquidity</span><span>Review</span></div>
        {filtered.length ? filtered.map(item => <button key={item.chain + item.address} onClick={() => setSelected(item)} className="w-full text-left grid grid-cols-2 md:grid-cols-[2fr_.8fr_1fr_1fr_1fr_.7fr] gap-y-2 px-5 py-4 border-b hairline last:border-0 hover:bg-[#eeece3] transition-colors">
          <div className="flex items-center gap-3 col-span-2 md:col-span-1 min-w-0"><div className="w-9 h-9 bg-[#e5e3d8] flex items-center justify-center rounded-full text-[11px] serif overflow-hidden">{item.image ? <Image src={item.image} alt="" width={36} height={36} sizes="36px" unoptimized loading="lazy" className="w-full h-full rounded-full object-cover"/> : item.symbol.slice(0, 2)}</div><div className="min-w-0"><div className="text-[13px] font-medium truncate">{item.name}</div><div className="text-[10px] text-[#85877c] mt-1">{item.symbol} · {item.chain}</div></div></div>
          <div><div className="md:hidden eyebrow mb-1">Price</div><div className="text-[12px] tabular-nums">{item.priceUsd ? "$" + Number(item.priceUsd).toPrecision(5) : "—"}</div></div>
          <div><div className="md:hidden eyebrow mb-1">24h change</div><div className={"text-[12px] tabular-nums " + (item.change24h >= 0 ? "text-[#637958]" : "text-[#a45e4c]")}>{item.change24h >= 0 ? "+" : ""}{item.change24h?.toFixed(2)}%</div></div>
          <div><div className="md:hidden eyebrow mb-1">Volume</div><div className="text-[12px]">{money(item.volume24h)}</div></div>
          <div><div className="md:hidden eyebrow mb-1">Liquidity</div><div className="text-[12px]">{money(item.liquidityUsd)}</div></div>
          <div className="flex items-center justify-end md:justify-start"><span className="text-[10px] uppercase tracking-wider text-[#8b6842] border border-[#d8c8b3] px-2 py-1">Unreviewed</span><ChevronRight size={14} className="ml-2 text-[#96978c]"/></div>
        </button>) : <div className="px-6 py-14 text-center"><div className="serif text-2xl mb-2">{payload.mode === "loading" ? "Gathering the field…" : "No matching signals"}</div><p className="text-[12px] text-[#777b70]">{payload.mode === "unavailable" ? "The live data provider is temporarily unavailable. Try again shortly." : "Try another search or network filter."}</p></div>}
      </div>
      <div className="flex flex-col sm:flex-row justify-between gap-3 mt-4 text-[10px] text-[#85877c]"><span>Source: {payload.source || "DexScreener public endpoints"} · Cached briefly to respect provider limits.</span><span>{payload.updatedAt ? "Updated " + new Date(payload.updatedAt).toLocaleString() : "Waiting for first update"}</span></div>
      <p className="text-[10px] leading-5 text-[#8a8b80] mt-4 max-w-3xl">Market data can be incomplete, delayed, manipulated or unavailable. New-token feeds are especially vulnerable to wash trading, spoofed liquidity and impersonation. This feed is a discovery starting point—not a recommendation.</p>
    </div>
    {selected && <div className="fixed inset-0 z-50 bg-[#20251f]/45 flex justify-end" onClick={() => setSelected(null)}>
      <aside onClick={event => event.stopPropagation()} className="bg-[#f5f3ec] w-full max-w-[520px] h-full overflow-y-auto p-7 md:p-10 shadow-2xl">
        <button onClick={() => setSelected(null)} className="text-[11px] uppercase tracking-widest text-[#777b70] mb-12">← Back to field</button>
        <div className="eyebrow mb-3">Preliminary discovery · {selected.chain}</div><h2 className="serif text-[42px] leading-tight">{selected.name}</h2><div className="text-[12px] text-[#777b70] mt-2">{selected.symbol} · {selected.address.slice(0, 8)}…{selected.address.slice(-6)}</div>
        <div className="grid grid-cols-2 gap-px bg-[#d8d6cb] border border-[#d8d6cb] my-8"><Metric label="Price" value={selected.priceUsd ? "$" + Number(selected.priceUsd).toPrecision(6) : "—"}/><Metric label="24h change" value={(selected.change24h >= 0 ? "+" : "") + selected.change24h.toFixed(2) + "%"}/><Metric label="24h volume" value={money(selected.volume24h)}/><Metric label="Reported liquidity" value={money(selected.liquidityUsd)}/></div>
        <div className="bg-[#eee4d8] p-5 mb-7"><div className="eyebrow !text-[#916b42] mb-2">Research status</div><p className="serif text-[22px]">Not yet independently assessed.</p><p className="text-[12px] leading-5 text-[#6e6255] mt-2">{selected.note}</p></div>
        <SecurityPanel chain={selected.chain} address={selected.address}/>
        <h3 className="serif text-[25px] mb-3">What this feed can tell us</h3><p className="text-[13px] leading-6 text-[#686d63]">This record is sourced from a public market-data endpoint. It provides a starting point for investigating activity and liquidity—not evidence that the project is legitimate, safe, useful or undervalued.</p>
        <h3 className="serif text-[25px] mt-8 mb-3">Before going further</h3><ul className="list-disc pl-5 text-[12px] leading-6 text-[#686d63] space-y-1"><li>Verify the contract address from independently confirmed official channels.</li><li>Check holder concentration, deployer permissions and liquidity ownership.</li><li>Look for independent audits and read their scope and limitations.</li><li>Never connect a wallet or sign a transaction just to view research.</li></ul>
        {selected.url && <a href={selected.url} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 border-b border-[#8b8d7e] pb-2 text-[11px] uppercase tracking-widest">Open market-data source <ArrowUpRight size={13}/></a>}
        <div className="mt-12 pt-5 border-t hairline text-[10px] text-[#85877c]">Data from DexScreener. No security audit or investment recommendation is implied.</div>
      </aside>
    </div>}
  </section>;
}
