import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const nav = [{ to: "/", label: "Races" }, { to: "/race/$slug", params: { slug: "australia-2026" }, label: "Analysis" }, { to: "/ask", label: "Ask SAIF1" }] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (state) => state.location.pathname });
  return <div className="min-h-screen bg-background text-foreground">
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand" aria-label="SAIF1 home"><span>SAIF</span><b>1</b></Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map((item) => <Link key={item.label} to={item.to} params={"params" in item ? item.params : undefined} className={path === item.to || (item.label === "Analysis" && path.startsWith("/race")) ? "nav-link active" : "nav-link"}>{item.label}</Link>)}
        </nav>
        <div className="flex items-center gap-3"><span className="live-mark"><i /> DATA LAB</span><Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X /> : <Menu />}</Button></div>
      </div>
      {open && <nav className="mobile-nav" aria-label="Mobile navigation">{nav.map((item) => <Link key={item.label} to={item.to} params={"params" in item ? item.params : undefined} onClick={() => setOpen(false)} className="nav-link">{item.label}</Link>)}</nav>}
    </header>
    {children}
    <footer className="site-footer"><div className="page-width flex flex-col justify-between gap-4 sm:flex-row"><div><span className="brand text-base"><span>SAIF</span><b>1</b></span><p>Independent race data analysis.</p></div><p>Not affiliated with Formula 1, the FIA, or any team.</p></div></footer>
  </div>;
}
