import { Activity, BookOpen, Compass, ShieldAlert } from "lucide-react";
import DiscoveryFeed from "./DiscoveryFeed";

export default function Home() {
  return <main className="min-h-screen">
    <header className="border-b hairline"><div className="max-w-7xl mx-auto px-6 md:px-10 h-[76px] flex items-center justify-between">
      <a href="#" className="serif text-[27px] tracking-[.13em]">MORROW<span className="text-[#9b784d]">.</span></a>
      <nav className="hidden md:flex items-center gap-9 text-[12px] text-[#62675d]"><a href="#discover" className="quiet-link">Discover</a><a href="#method" className="quiet-link">Our method</a><a href="#principles" className="quiet-link">Principles</a></nav>
      <div className="flex items-center gap-3"><span className="hidden sm:block eyebrow">Independent research desk</span><span className="w-2 h-2 rounded-full bg-[#718264]"/></div>
    </div></header>

    <section className="max-w-7xl mx-auto px-6 md:px-10 pt-16 md:pt-24 pb-16"><div className="grid md:grid-cols-[1.25fr_.75fr] gap-12 items-end">
      <div><div className="eyebrow mb-7 flex items-center gap-3"><span className="w-8 h-px bg-[#9b784d]"/> The early signal, carefully examined</div>
        <h1 className="serif text-[54px] md:text-[76px] leading-[.99] tracking-[-.045em] max-w-[760px]">Tomorrow has a way of <i className="text-[#68765d]">revealing itself.</i></h1>
        <p className="text-[#686d63] text-[15px] leading-7 max-w-[510px] mt-8">Emerging crypto projects, investigated before the crowd arrives. We separate observable signals from the stories being told about them.</p>
        <a href="#discover" className="inline-flex items-center gap-3 mt-9 text-[12px] uppercase tracking-[.15em] border-b border-[#8b8d7e] pb-2">Explore the field <span aria-hidden="true">↘</span></a>
      </div>
      <div className="border-l hairline pl-7 md:pl-9 pb-1"><div className="eyebrow mb-5">A note on certainty</div><p className="serif text-[25px] leading-[1.3]">A promising signal is a reason to investigate. <span className="text-[#7c806f]">Never a reason to suspend judgment.</span></p><p className="text-[11px] leading-5 text-[#777b70] mt-5">No predictions. No guaranteed returns. No paid placement in research rankings.</p></div>
    </div></section>

    <DiscoveryFeed />

    <section id="method" className="max-w-7xl mx-auto px-6 md:px-10 py-20"><div className="grid md:grid-cols-[.8fr_1.2fr] gap-14">
      <div><div className="eyebrow mb-4">02 / How we investigate</div><h2 className="serif text-[42px] leading-[1.05]">Good questions come before good stories.</h2><p className="text-[13px] leading-6 text-[#73776d] mt-6">A token appearing on a feed is only the beginning. A proper MORROW assessment will connect independent evidence across the project, its market, its code and its people.</p></div>
      <div className="grid sm:grid-cols-2 gap-x-10">{[
        ["01","Identity & legitimacy","Official domains, team identity, legal entities and impersonation checks."],
        ["02","Product & execution","Working product, public development, integrations and verifiable usage."],
        ["03","Token structure","Supply, unlocks, allocation, concentration and incentives."],
        ["04","Market integrity","Liquidity depth, holder distribution, trading quality and venue risk."],
        ["05","Contract & control","Permissions, ownership, upgradeability, minting and independent security findings."],
        ["06","Evidence confidence","Source quality, corroboration, missing facts and how recently each claim was checked."],
      ].map(([number,title,description]) => <div key={number} className="border-t hairline py-5"><div className="eyebrow mb-3">{number}</div><h3 className="serif text-[22px]">{title}</h3><p className="text-[12px] leading-5 text-[#777b70] mt-2">{description}</p></div>)}</div>
    </div></section>

    <section id="principles" className="bg-[#263027] text-[#f5f3ec]"><div className="max-w-7xl mx-auto px-6 md:px-10 py-16 grid md:grid-cols-[1fr_1fr] gap-12">
      <div><div className="eyebrow !text-[#b8bcae] mb-4">03 / The MORROW standard</div><h2 className="serif text-[40px] leading-tight">Trust is built in the details we choose not to hide.</h2></div>
      <div className="space-y-5 text-[13px] leading-6 text-[#d0d2c8]">
        <p className="flex gap-3"><ShieldAlert size={17} className="shrink-0 mt-1 text-[#c39a68]"/>Risks are not buried beneath opportunity language. Critical unknowns remain visible.</p>
        <p className="flex gap-3"><BookOpen size={17} className="shrink-0 mt-1 text-[#c39a68]"/>Claims will link to their underlying evidence, with source dates and confidence.</p>
        <p className="flex gap-3"><Activity size={17} className="shrink-0 mt-1 text-[#c39a68]"/>Past assessments will remain part of the record, including projects that fail.</p>
        <p className="flex gap-3"><Compass size={17} className="shrink-0 mt-1 text-[#c39a68]"/>No paid rankings, hidden token allocations or automatic trades.</p>
      </div>
    </div></section>

    <footer className="max-w-7xl mx-auto px-6 md:px-10 py-8 flex flex-col md:flex-row justify-between gap-4 text-[10px] text-[#85877c]"><span className="serif text-[19px] tracking-[.12em] text-[#343a32]">MORROW.</span><span>Independent discovery. Evidence before excitement.</span><span>© {new Date().getFullYear()} MORROW · Informational research, not investment advice.</span></footer>
  </main>;
}
