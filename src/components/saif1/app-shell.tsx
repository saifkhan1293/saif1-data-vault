import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (state) => state.location.pathname });
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand" aria-label="SAIF1 home">
            <span>SAIF</span>
            <b>1</b>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            <Link to="/" className={path === "/" ? "nav-link active" : "nav-link"}>
              Races
            </Link>
            <Link
              to="/race/$slug"
              params={{ slug: "australia-2026" }}
              className={path.startsWith("/race") ? "nav-link active" : "nav-link"}
            >
              Analysis
            </Link>
            <Link to="/ask" className={path === "/ask" ? "nav-link active" : "nav-link"}>
              Ask SAIF1
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="live-mark">
              <i /> DATA LAB
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setOpen(!open)}
              aria-label="Toggle navigation"
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {open && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <Link to="/" onClick={() => setOpen(false)} className="nav-link">
              Races
            </Link>
            <Link
              to="/race/$slug"
              params={{ slug: "australia-2026" }}
              onClick={() => setOpen(false)}
              className="nav-link"
            >
              Analysis
            </Link>
            <Link to="/ask" onClick={() => setOpen(false)} className="nav-link">
              Ask SAIF1
            </Link>
          </nav>
        )}
      </header>
      {children}
      <footer className="site-footer">
        <div className="page-width flex flex-col justify-between gap-4 sm:flex-row">
          <div>
            <span className="brand text-base">
              <span>SAIF</span>
              <b>1</b>
            </span>
            <p>Independent race data analysis.</p>
          </div>
          <div className="text-right">
            <p>Not affiliated with Formula 1, the FIA, or any team.</p>
            <p>
              Circuit outlines from{" "}
              <a
                href="https://github.com/julesr0y/f1-circuits-svg"
                target="_blank"
                rel="noreferrer"
              >
                f1-circuits-svg
              </a>{" "}
              by ROY Jules, licensed{" "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 4.0
              </a>
              .
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
